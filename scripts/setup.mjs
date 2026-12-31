import { copyFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

// Private identifiers stay in ignored files. Only the examples are versioned.
export const configs = [
  'cloudflare.local',
  'wrangler.prod-admin',
  'wrangler.preprod-db',
]

export function prepareConfigs(root) {
  const missing = configs.filter((n) => !existsSync(join(root, n + '.json')))
  for (const name of missing)
    copyFileSync(join(root, name + '.example.json'), join(root, name + '.json'))
  return missing
}

if (process.argv[1] === fileURLToPath(import.meta.url))
  for (const name of prepareConfigs(join(import.meta.dirname, '..')))
    console.log('Configuration à compléter : ' + name + '.json')
