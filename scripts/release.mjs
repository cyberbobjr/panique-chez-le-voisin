import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { bump } from './semver.mjs'
const run = (...args) => execFileSync('npm', args, { stdio: 'inherit' })
const old = JSON.parse(readFileSync('package.json', 'utf8')).version
const version = bump(old, process.argv[2])
run('test')
const set = (v) =>
  run('version', v, '--no-git-tag-version', '--ignore-scripts', '--no-audit')
set(version)
try {
  run('run', 'build')
} catch (error) {
  set(old)
  throw error
}
console.log('Version ' + version + ' prête.')
