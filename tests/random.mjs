import test from 'node:test'
import assert from 'node:assert/strict'
import {
  nextState,
  randomStream,
  scale,
} from '../shared/domain/random.ts'

test('nextState advances the 1.9.1 linear congruential step as an unsigned 32-bit value', () => {
  assert.equal(nextState(0), 1013904223)
  assert.equal(nextState(1), 1015568748)
  assert.equal(nextState(0xffffffff), 1012239698)
  assert.equal(nextState(-1), 1012239698)
})

test('scale maps a state to an index below the limit by floor of its fraction', () => {
  assert.equal(scale(0, 10), 0)
  assert.equal(scale(2147483648, 10), 5)
  assert.equal(scale(4294967295, 10), 9)
  assert.equal(scale(1013904223, 7), Math.floor((1013904223 / 4294967296) * 7))
})

test('randomStream draws the same sequence as stepping the state and scaling it', () => {
  const draw = randomStream(123456789)
  let state = 123456789
  for (const limit of [4, 17, 2, 100, 4294967296]) {
    state = nextState(state)
    assert.equal(draw(limit), scale(state, limit))
  }
})

test('randomStream keeps separate state for each stream it creates', () => {
  const first = randomStream(42)
  const second = randomStream(42)
  assert.equal(first(9), second(9))
  assert.equal(first(9), second(9))
})
