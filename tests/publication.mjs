import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  mkdtempSync,
  mkdirSync,
  rmSync,
  writeFileSync,
  readFileSync,
} from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { publish } from '../scripts/publish.mjs'

// No real child process or Cloudflare access in these scenarios.
function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'panique-publish-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const put = (path, value) => writeFileSync(join(root, path), value)
  mkdirSync(join(root, 'dist'))
  mkdirSync(join(root, 'functions'))
  put('package.json', JSON.stringify({ version: '1.6.0' }))
  put('wrangler.duo.prod.json', readFileSync('wrangler.duo.prod.json'))
  put('dist/index.html', '<html></html>')
  put('dist/_routes.json', '{}')
  put('dist/sw.js', "({ release: '1.6.0' })")
  put('Panique.html', 'solo')
  put('functions/room.ts', 'fixture')
  const calls = []
  const state = {
    worker: 'old-worker',
    site: 'old-site',
    failure: '',
    source: 'worker v1',
  }
  function run(bin, args, { env = {} } = {}) {
    const record = (entry) =>
      writeFileSync(env.WRANGLER_OUTPUT_FILE_PATH, JSON.stringify(entry) + '\n')
    const line = [bin, ...args].join(' ')
    calls.push(line)
    if (
      state.failure &&
      (state.failure === 'worker-write'
        ? line === 'wrangler deploy --config wrangler.duo.prod.json'
        : line.includes(state.failure))
    )
      throw Error('échec simulé')
    if (line.startsWith('wrangler pages functions build')) {
      for (const arg of args.filter((v) => v.startsWith('--out'))) {
        writeFileSync(arg.split('=')[1], 'fixture')
      }
    }
    if (line.includes('deployments list'))
      return JSON.stringify([
        { versions: [{ version_id: state.worker, percentage: 100 }] },
      ])
    if (line.includes('pages deployment list'))
      return JSON.stringify([
        {
          Id: state.site,
          Status:
            (state.site === 'new-site' && state.status) || '2 minutes ago',
          Branch: 'main',
          Environment: 'Production',
        },
      ])
    if (line.startsWith('wrangler deploy ')) {
      if (args.includes('--dry-run')) {
        const out = args[args.indexOf('--outdir') + 1]
        mkdirSync(out, { recursive: true })
        writeFileSync(join(out, 'worker.js'), state.source)
      } else {
        state.worker += '-new'
        record({
          type: 'deploy',
          worker_name: 'raton-rafgab-duo',
          version_id: state.returnedWorker ?? state.worker,
        })
      }
    }
    if (line.startsWith('wrangler pages deploy ')) {
      state.site = 'new-site'
      record({
        type: 'pages-deploy-detailed',
        pages_project: 'raton-news-cap',
        deployment_id: state.returnedSite ?? state.site,
        environment: 'production',
      })
    }
  }
  const go = (...args) =>
    publish(args, {
      root,
      run,
      log: () => {},
      networkDisabled: state.networkDisabled ?? false,
    })
  const writes = () =>
    calls.filter(
      (c) => /^wrangler (pages )?deploy /.test(c) && !c.includes('--dry-run'),
    )
  return { go, writes, calls, put, state, root, run }
}

test('la simulation par défaut compile les deux services sans accès Cloudflare', (t) => {
  const { go, calls, writes } = fixture(t)
  go()
  assert.deepEqual(calls.slice(0, 2), ['npm test', 'npm run build'])
  assert.ok(
    calls.some((c) =>
      c.includes('deploy --config wrangler.duo.prod.json --dry-run'),
    ),
  )
  assert.ok(calls.some((c) => c.startsWith('wrangler pages functions build')))
  assert.equal(calls.length, 4)
  assert.deepEqual(writes(), [])
})

test('publication de la version préparée, duo avant Pages, puis recette', (t) => {
  const { go, writes, calls, root } = fixture(t)
  go('--production', '--version', '1.6.0')
  assert.deepEqual(writes(), [
    'wrangler deploy --config wrangler.duo.prod.json',
    'wrangler pages deploy dist --project-name raton-news-cap --branch main',
  ])
  assert.equal(calls.at(-1), 'npm run verify:production')
  assert.ok(
    !calls.some(
      (c) => c.startsWith('npm run release') || c.includes('npm version'),
    ),
  )
  assert.equal(
    JSON.parse(readFileSync(join(root, 'package.json'))).version,
    '1.6.0',
  )
})

test('aucune mutation pour une version inattendue, un ancien argument ou une autre cible', (t) => {
  const { go, writes, put } = fixture(t)
  for (const args of [
    ['--version', '1.7.0'],
    ['minor'],
    ['--dry-run', '--production'],
    ['--prepare-mcp', '--production'],
    ['--prepare-mcp', '--dry-run'],
    ['--project-name', 'autre'],
    ['--version'],
  ])
    assert.throws(() => go(...args))
  put('wrangler.duo.prod.json', '{"name":"autre"}')
  assert.throws(() => go('--production'))
  assert.deepEqual(writes(), [])
})

test('échec local ou accès Cloudflare indisponible avant tout envoi', (t) => {
  const { go, writes, state, put } = fixture(t)
  for (const stage of [
    'npm test',
    'npm run build',
    '--dry-run',
    'pages functions build',
    'pages deployment list',
    'deployments list',
  ]) {
    state.failure = stage
    assert.throws(() => go('--production'))
  }
  state.failure = ''
  put('dist/sw.js', "({ release: '1.5.0' })")
  assert.throws(() => go('--production'))
  assert.deepEqual(writes(), [])
})

test('une panne du Worker bloque le transfert du site', (t) => {
  const { go, writes, state } = fixture(t)
  state.failure = 'worker-write'
  assert.throws(() => go('--production'), /Déploiement duo/)
  assert.equal(writes().length, 1)
})

test('reprise après échec Pages, sans redéployer le même Worker actif', (t) => {
  const { go, writes, state } = fixture(t)
  state.failure = 'pages deploy dist'
  assert.throws(() => go('--production'), /Pages/)
  state.failure = ''
  go('--production')
  assert.equal(
    writes().filter((x) => x.startsWith('wrangler deploy ')).length,
    1,
  )
  assert.equal(
    writes().filter((x) => x.startsWith('wrangler pages deploy ')).length,
    2,
  )
})

test('ne pas réutiliser un Worker modifié ou remplacé entre deux essais', (t) => {
  for (const change of [{ worker: 'other-worker' }, { source: 'worker v2' }]) {
    const { go, writes, state } = fixture(t)
    state.failure = 'pages deploy dist'
    assert.throws(() => go('--production'))
    Object.assign(state, change, { failure: '' })
    go('--production')
    assert.equal(
      writes().filter((x) => x.startsWith('wrangler deploy ')).length,
      2,
    )
  }
})

test('un échec HTTPS est distingué du transfert sans nouvelle écriture distante', (t) => {
  const { go, writes, state } = fixture(t)
  state.failure = 'verify:production'
  assert.throws(() => go('--production'), /verify:production/)
  assert.equal(writes().length, 2)
})

test('un déploiement concurrent ou une publication Pages en attente ne valent pas confirmation', (t) => {
  for (const problem of [
    { returnedWorker: 'unexpected' },
    { returnedSite: 'unexpected' },
    { status: 'Active' },
    { status: 'Failure' },
  ]) {
    const { go, state, calls } = fixture(t)
    Object.assign(state, problem)
    assert.throws(() => go('--production'))
    assert.ok(!calls.includes('npm run verify:production'))
    if (problem.returnedWorker)
      assert.ok(!calls.some((c) => c.startsWith('wrangler pages deploy ')))
  }
})

test('réseau Codex coupé ou connecteur choisi, préparation privée sans authentification Wrangler', (t) => {
  for (const restricted of [true, false]) {
    const { state, root, calls, go, put, writes } = fixture(t)
    state.networkDisabled = restricted
    mkdirSync(join(root, 'dist/assets'))
    put('dist/assets/index-A.js', 'test')
    const result = go(
      restricted ? '--production' : '--prepare-mcp',
      '--version',
      '1.6.0',
    )
    assert.ok(result?.directory)
    t.after(() => rmSync(result.directory, { recursive: true, force: true }))
    assert.equal(result.pending, restricted)
    assert.equal(calls.length, 4)
    assert.deepEqual(writes(), [])
    const read = (name) => readFileSync(join(result.directory, name), 'utf8')
    const assets = JSON.parse(read('assets.json'))
    assert.equal(
      assets.find((f) => f.name === '/assets/index-A.js').hash,
      'db8b388a5850d9e1f5421d4053574436',
    )
    assert.ok(!assets.some((f) => f.name === '/_routes.json'))
    assert.equal(read('worker.js'), state.source)
    assert.equal(read('routing.json'), 'fixture')
    assert.equal(read('functions.bundle'), 'fixture')
    put('dist/assets/index-A.js', 'change')
    assert.equal(read('dist/assets/index-A.js'), 'test')
  }
})
test('un fichier privé dans dist bloque la préparation du connecteur', (t) => {
  const { go, put, writes } = fixture(t)
  put('dist/.env', 'fixture')
  assert.throws(() => go('--prepare-mcp'), /public/)
  assert.deepEqual(writes(), [])
})
