import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createScreenMachine, canMove } from '../frontend/adapters/browser/screen-machine.ts'

test('a new screen machine starts on the menu and reports the state it left', () => {
  const screen = createScreenMachine()
  assert.equal(screen.state, 'menu')
  assert.equal(screen.go('play'), 'menu')
  assert.equal(screen.state, 'play')
})

test('a running game can pause, end or return to the menu', () => {
  for (const next of ['pause', 'end', 'menu']) {
    assert.ok(canMove('play', next), `play to ${next}`)
  }
})

test('a paused or finished game can resume or go back to the menu', () => {
  for (const from of ['pause', 'end'])
    for (const next of ['play', 'menu']) assert.ok(canMove(from, next))
})

test('the menu cannot pause or end a game that is not running', () => {
  assert.equal(canMove('menu', 'pause'), false)
  assert.equal(canMove('menu', 'end'), false)
  assert.equal(canMove('pause', 'end'), false)
})

test('an illegal screen change throws and keeps the current screen', () => {
  const screen = createScreenMachine()
  assert.throws(() => screen.go('pause'), /menu to pause/)
  assert.equal(screen.state, 'menu')
})
