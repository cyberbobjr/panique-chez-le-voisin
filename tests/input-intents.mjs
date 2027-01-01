import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  moveIntent,
  walkPace,
  isMoveKey,
} from '../frontend/adapters/browser/input-controller.ts'
import { joystick } from '../frontend/adapters/browser/joystick.ts'

test('arrow keys and WASD merge into one direction with opposite keys cancelling', () => {
  assert.deepEqual(moveIntent(new Set(['ArrowRight', 'KeyW']), { x: 0, y: 0 }), {
    x: 1,
    y: -1,
  })
  assert.deepEqual(moveIntent(new Set(['KeyA', 'ArrowLeft']), { x: 0, y: 0 }), {
    x: -1,
    y: 0,
  })
  assert.deepEqual(moveIntent(new Set(['ArrowLeft', 'ArrowRight']), { x: 0, y: 0 }), {
    x: 0,
    y: 0,
  })
})

test('the joystick adds its vector to the keyboard direction', () => {
  assert.deepEqual(moveIntent(new Set(['KeyS']), { x: 0.5, y: -0.25 }), {
    x: 0.5,
    y: 0.75,
  })
})

test('holding shift slows the walk in proportion to the direction length', () => {
  assert.equal(walkPace(false, 3, 4), 1)
  assert.equal(walkPace(true, 0.3, 0.4), 0.34)
  assert.equal(walkPace(true, 3, 4), 0.34 / 5)
})

test('only movement, sneaking and action keys are game keys', () => {
  for (const code of ['ArrowUp', 'KeyD', 'ShiftRight', 'Space'])
    assert.equal(isMoveKey(code), true, code)
  assert.equal(isMoveKey('Enter'), false)
  assert.equal(isMoveKey('KeyQ'), false)
})

test('a stick inside the dead zone gives no movement', () => {
  assert.deepEqual(joystick(1, 1, 30), { x: 0, y: 0 })
})

test('the joystick keeps its direction and grows with the thumb distance up to full power', () => {
  const near = joystick(0, 10, 30)
  const far = joystick(0, 40, 30)
  assert.ok(near.y > 0 && near.x === 0)
  assert.ok(far.y > near.y)
  assert.equal(far.y, 1)
  const diagonal = joystick(6, 8, 30)
  assert.ok(Math.abs(Math.hypot(diagonal.x, diagonal.y) - 0.46) < 1e-9)
  assert.ok(Math.abs(diagonal.x / diagonal.y - 6 / 8) < 1e-9)
})
