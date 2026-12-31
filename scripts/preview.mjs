import { spawn } from 'node:child_process'
import manifest from '../package.json' with { type: 'json' }

function run(key) {
  const [bin, ...args] = manifest.scripts[key].split(' ')
  return spawn(bin, args, {
    stdio: ['ignore', 'inherit', 'inherit'],
    env: { ...process.env, WRANGLER_HIDE_BANNER: 'true' },
  })
}
const duo = run('preview:duo')
const pages = run('preview:serve')
function stop() {
  for (const child of [duo, pages])
    if (child.exitCode === null) child.kill('SIGTERM')
}
for (const child of [duo, pages])
  child.once('exit', (code) => {
    if (code) process.exitCode = code
    stop()
  })
process.once('SIGINT', stop)
process.once('SIGTERM', stop)
console.log(
  'Jeu local   http://127.0.0.1:8791/\nAdministration   http://127.0.0.1:8791/pilotage/',
)
