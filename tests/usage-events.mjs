import test from 'node:test'
import assert from 'node:assert/strict'
import { usageEvents, countUsage } from '../shared/application/usage.ts'

test('les événements d’usage gardent leur ordre de rapport', () => {
  assert.deepEqual(usageEvents, ['start', 'resume', 'win', 'caught', 'timeout'])
})

test('countUsage additionne un événement sur tous les modes ou sur un seul mode', () => {
  const rows = [
    { event: 'start', mode: 1, total: 2 },
    { event: 'start', mode: 2, total: 3 },
    { event: 'win', mode: 1, total: 5 },
  ]
  assert.equal(countUsage(rows, 'start'), 5)
  assert.equal(countUsage(rows, 'start', 2), 3)
  assert.equal(countUsage(rows, 'caught'), 0)
})
