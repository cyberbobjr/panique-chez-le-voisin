import test from 'node:test'
import assert from 'node:assert/strict'
import { residents } from '../shared/domain/catalog.generated.ts'
import { profile } from '../shared/domain/behavior.ts'

test('un voisin sans entrée dans le registre garde le comportement commun', () => {
  assert.deepEqual(profile('classic'), {})
})

test('chaque voisin avec des phases dans le catalogue a son profil dans le registre', () => {
  const owners = Object.values(residents).filter(
    (r) => r.role === 'owner' && r.phases.length,
  )
  assert.ok(owners.length >= 4)
  for (const owner of owners)
    assert.notDeepEqual(profile(owner.id), {}, `${owner.id} has no profile`)
})

test('la mamie garde sa lenteur du catalogue et le bricoleur ignore les leurres', () => {
  assert.equal(profile('grandma').gait, residents.grandma.tuning.grandmaFactor)
  assert.equal(profile('handyman').ignoresDecoy, true)
  assert.equal(profile('classic').ignoresDecoy, undefined)
})
