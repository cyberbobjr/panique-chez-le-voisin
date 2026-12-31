import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { configs, prepareConfigs } from '../scripts/setup.mjs'

test('la préparation crée les configurations locales absentes et conserve les existantes', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'raton-setup-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  for (const name of configs)
    writeFileSync(join(root, name + '.example.json'), 'modele')
  const [kept, ...missing] = configs
  writeFileSync(join(root, kept + '.json'), 'personnel')
  assert.deepEqual(prepareConfigs(root), missing)
  assert.equal(readFileSync(join(root, kept + '.json'), 'utf8'), 'personnel')
  for (const name of missing)
    assert.equal(readFileSync(join(root, name + '.json'), 'utf8'), 'modele')
  assert.deepEqual(prepareConfigs(root), [])
})
