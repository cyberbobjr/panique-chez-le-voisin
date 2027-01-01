import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { prepareConnector } from './cloudflare-package.mjs'

const config = 'wrangler.duo.prod.json'
const project = ['--project-name', 'raton-news-cap']
const worker = ['--config', config]

function execute(bin, args, { capture = false, env = {} } = {}) {
  return execFileSync(bin, args, {
    encoding: 'utf8',
    stdio: ['ignore', capture ? 'pipe' : 'inherit', 'inherit'],
    env: { ...process.env, ...env, WRANGLER_HIDE_BANNER: 'true' },
  })
}

export function publish(
  args,
  {
    root = process.cwd(),
    run = execute,
    log = console.log,
    networkDisabled = ['1', 'true'].includes(
      process.env.CODEX_SANDBOX_NETWORK_DISABLED,
    ),
  } = {},
) {
  const [major, minor] = process.versions.node.split('.').map(Number)
  if (major < 22 || (major === 22 && minor < 18))
    throw Error('Node.js 22.18 ou plus récent requis.')
  const { values } = parseArgs({
    args,
    options: {
      production: { type: 'boolean' },
      'dry-run': { type: 'boolean' },
      'prepare-mcp': { type: 'boolean' },
      version: { type: 'string' },
    },
  })
  if (
    values.production &&
    (values['dry-run'] || process.env.npm_config_dry_run === 'true')
  )
    throw Error('Modes production et simulation incompatibles.')
  if (values['prepare-mcp'] && (values.production || values['dry-run']))
    throw Error('Choisir un seul mode de publication.')
  const connector =
    values['prepare-mcp'] || (values.production && networkDisabled)
  const read = (path) => readFileSync(join(root, path), 'utf8')
  const version = JSON.parse(read('package.json')).version
  if (
    !/^\d+\.\d+\.\d+$/.test(version) ||
    (values.version !== undefined && values.version !== version)
  )
    throw Error(
      'Version demandée différente de la version préparée ' + version + '.',
    )
  const settings = JSON.parse(read(config))
  if (
    settings.name !== 'raton-rafgab-duo' ||
    settings.main !== 'duo/worker.ts' ||
    settings.workers_dev !== false ||
    settings.preview_urls !== false ||
    settings.routes ||
    settings.route ||
    !settings.durable_objects?.bindings?.some(
      (b) => b.name === 'ROOMS' && b.class_name === 'Room' && !b.script_name,
    ) ||
    !settings.ratelimits?.some(
      (b) => b.name === 'LIMIT' && b.namespace_id === '879401',
    )
  )
    throw Error('Cible du serveur duo inattendue.')
  const temp = mkdtempSync(join(tmpdir(), 'raton-release-'))
  const bundle = join(temp, 'duo')
  const env = { WRANGLER_LOG_PATH: join(temp, 'wrangler.log') }
  const cf = (...args) => run('wrangler', args, { env })
  const list = (...args) =>
    JSON.parse(run('wrangler', [...args, '--json'], { capture: true, env }))
  // Structured receipts belong to this invocation, even if another deploy runs in parallel.
  function upload(type, ...args) {
    const output = join(temp, type + '.jsonl')
    run('wrangler', args, {
      env: { ...env, WRANGLER_OUTPUT_FILE_PATH: output },
    })
    const entry = readFileSync(output, 'utf8')
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line))
      .find((item) => item.type === type)
    if (!entry) throw Error('Accusé de réception Wrangler introuvable.')
    return entry
  }
  function activeDuo() {
    // Wrangler 4 lists Worker deployments in chronological order.
    const versions = list('deployments', 'list', ...worker).at(-1)?.versions
    if (
      versions?.length !== 1 ||
      versions[0].percentage !== 100 ||
      !versions[0].version_id
    )
      throw Error('Version active du duo indéterminée.')
    return versions[0].version_id
  }
  function productionSite(afterUpload = false) {
    const current = list(
      'pages',
      'deployment',
      'list',
      ...project,
      '--environment',
      'production',
    )[0]
    if (
      !current?.Id ||
      current.Environment !== 'Production' ||
      current.Branch !== 'main'
    )
      throw Error('Branche ou projet Pages de production inattendu.')
    // In Wrangler 4 a successful deployment has a relative date in Status.
    if (
      !current.Status ||
      /^(active|queued|pending|idle|running|initializing|building|deploying)$/i.test(
        current.Status,
      ) ||
      (afterUpload &&
        /^(fail(ed|ure)?|cancelled|canceled|unknown|skipped)$/i.test(
          current.Status,
        ))
    )
      throw Error('État Pages à vérifier dans Cloudflare.')
    return current.Id
  }
  let stage = 'Préparation locale'
  try {
    log(
      'Panique v' +
        version +
        ' · ' +
        (connector
          ? 'préparation pour le connecteur Cloudflare'
          : values.production
            ? 'production'
            : 'simulation'),
    )
    run('npm', ['test'])
    // Publication always ships the deployable dashboard, never local Cloudflare links.
    run('npm', ['run', 'build'], { env: { RATON_LOCAL_LINKS: '0' } })
    if (
      JSON.parse(read('package.json')).version !== version ||
      !read('dist/sw.js').includes("release: '" + version + "'") ||
      !read('dist/index.html') ||
      !read('Panique.html') ||
      !read('dist/_routes.json')
    )
      throw Error('Livrables incohérents avec la version attendue.')
    cf('deploy', ...worker, '--dry-run', '--outdir', bundle)
    cf(
      'pages',
      'functions',
      'build',
      '--build-output-directory=dist',
      '--compatibility-date=2026-12-30',
      '--outfile=' + join(temp, 'functions.bundle'),
      '--output-config-path=' + join(temp, 'routing.json'),
    )
    if (connector) {
      const directory = prepareConnector(root, temp, version)
      if (networkDisabled)
        log(
          'Réseau du terminal désactivé par Codex. Authentification Wrangler ignorée.',
        )
      log(
        'Envoi à effectuer via le connecteur Cloudflare du skill raton-release. Aucun transfert effectué.',
      )
      log('RATON_MCP_DIR=' + directory)
      return { directory, pending: !!values.production }
    }
    if (!values.production) {
      log('Simulation terminée. Aucun transfert vers Cloudflare.')
      return
    }

    stage = 'Accès Cloudflare. Aucun envoi effectué'
    const previousSite = productionSite()
    const previousWorker = activeDuo()
    log(
      'Avant publication · Pages ' + previousSite + ' · Duo ' + previousWorker,
    )
    const fingerprint = createHash('sha256')
      .update(version)
      .update(read(config))
      .update(readFileSync(join(bundle, 'worker.js')))
      .digest('hex')
    const pending = join(root, '.wrangler', 'pending-duo.json')
    const receipt = existsSync(pending)
      ? JSON.parse(readFileSync(pending, 'utf8'))
      : null
    if (
      receipt?.fingerprint === fingerprint &&
      receipt.worker === previousWorker
    ) {
      log('Reprise · serveur duo déjà en ligne et inchangé.')
    } else {
      stage = 'Déploiement duo à contrôler. Site non envoyé'
      const deployed = upload('deploy', 'deploy', ...worker)
      const id = activeDuo()
      if (
        id === previousWorker ||
        deployed.worker_name !== settings.name ||
        deployed.version_id !== id
      )
        throw Error('Nouvelle version du duo non confirmée.')
      mkdirSync(join(root, '.wrangler'), { recursive: true })
      writeFileSync(pending, JSON.stringify({ fingerprint, worker: id }))
      log('Duo actif · ' + id)
    }
    stage = 'Duo confirmé. Vérifier Pages avant de relancer la même version'
    const pages = upload(
      'pages-deploy-detailed',
      'pages',
      'deploy',
      'dist',
      ...project,
      '--branch',
      'main',
    )
    const id = productionSite(true)
    if (
      id === previousSite ||
      pages.pages_project !== project[1] ||
      pages.environment !== 'production' ||
      pages.deployment_id !== id
    )
      throw Error('Nouveau déploiement Pages non confirmé.')
    log('Pages · ' + id)
    stage =
      'Transferts effectués. Relancer uniquement npm run verify:production'
    run('npm', ['run', 'verify:production'])
    rmSync(pending, { force: true })
    log('Panique v' + version + ' vérifiée sur https://raton.promptima.app/')
  } catch (error) {
    throw Error(stage + ' — ' + error.message, { cause: error })
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  try {
    const prepared = publish(process.argv.slice(2))
    // A caller asking for production must never mistake staging for a deployment.
    if (prepared?.pending) process.exitCode = 2
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
