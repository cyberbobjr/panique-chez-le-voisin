import { test } from 'node:test'
import assert from 'node:assert/strict'
import { devices, events } from '../shared/domain/catalog.generated.ts'
import { deviceRules, ruleOf } from '../shared/domain/device-rules.ts'
import { eventRules } from '../shared/domain/event-rules.ts'
import { barrier } from '../shared/domain/barriers.ts'
import { deviceTraits, traitsOf } from '../shared/domain/device-traits.ts'

test('every catalog device effect has a device rule', () => {
  for (const spec of Object.values(devices))
    assert.ok(deviceRules[spec.effect], `missing rule for ${spec.effect}`)
})

test('every catalog event effect has an event rule', () => {
  for (const spec of Object.values(events))
    assert.ok(eventRules[spec.effect], `missing rule for ${spec.effect}`)
})

test('ruleOf resolves each device kind through its effect', () => {
  for (const [kind, spec] of Object.entries(devices))
    assert.equal(ruleOf(kind), deviceRules[spec.effect], kind)
})

test('a closed train blocks only its middle cell while a closed gate blocks every cell', () => {
  const cells = [10, 11, 12, 13, 14, 15, 16]
  const base = {
    cells,
    p: { x: 0, y: 0 },
    angle: 0,
    phase: 'active',
    t: 0,
    pulse: 0,
  }
  const train = { ...base, kind: 'train', n: 13 }
  const gate = { ...base, kind: 'gate', n: 10 }
  assert.equal(barrier(train, 13), true)
  assert.equal(barrier(train, 12), false)
  assert.equal(barrier(gate, 16), true)
})

test('traitsOf gives each device kind the traits of its effect', () => {
  for (const [kind, spec] of Object.entries(devices))
    assert.equal(traitsOf(kind), deviceTraits[spec.effect], kind)
})

test('a train closes at its anchor, a gate closes every cell and a tunnel is interior', () => {
  assert.equal(traitsOf('train').barrier, 'anchor')
  assert.equal(traitsOf('gate').barrier, 'cells')
  assert.equal(traitsOf('tunnel').interior, true)
})
