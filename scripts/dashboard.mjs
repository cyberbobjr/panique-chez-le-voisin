import { build } from 'vite'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(import.meta.dirname, '..')

// Private identifiers are read only for local launches (RATON_LOCAL_LINKS=1).
export function readLocalConfigs() {
  const read = (name) => JSON.parse(readFileSync(join(root, name), 'utf8'))
  return {
    account: read('cloudflare.local.json'),
    production: read('wrangler.prod-admin.json'),
    staging: read('wrangler.preprod-db.json'),
  }
}

export async function renderDashboard({ local, configs }) {
  const [bundle] = await build({
    publicDir: false,
    define: {
      __CLOUDFLARE_CONFIGS__: JSON.stringify(local ? configs : null),
    },
    build: {
      write: false,
      lib: { entry: join(root, 'dashboard/main.ts'), formats: ['es'] },
    },
  })
  const code = bundle.output[0].code.replaceAll('</script', '<\\/script')
  const html = readFileSync(join(root, 'dashboard/index.html'), 'utf8').replace(
    '/*APP*/',
    () => code,
  )
  return html
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const local = process.env.RATON_LOCAL_LINKS === '1'
  const html = await renderDashboard({
    local,
    configs: local ? readLocalConfigs() : null,
  })
  writeFileSync(
    join(root, 'server/dashboard.generated.ts'),
    'export default ' + JSON.stringify(html) + '\n',
  )
}
