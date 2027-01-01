import test from 'node:test'
import assert from 'node:assert/strict'
import { accepts, canMove, enter } from '../duo/room-state.ts'

test('An introducing room takes begin and leave, and refuses play commands', () => {
  assert.equal(accepts('introducing', 'begin', true), true)
  for (const type of ['pause', 'resume', 'input', 'rematch'])
    assert.equal(accepts('introducing', type, true), false, type)
  assert.equal(accepts('introducing', 'leave', true), true)
})

test('A playing room takes pause, input and leave, and refuses begin, resume and rematch', () => {
  for (const type of ['pause', 'input', 'leave'])
    assert.equal(accepts('playing', type, true), true, type)
  for (const type of ['begin', 'resume', 'rematch'])
    assert.equal(accepts('playing', type, true), false, type)
})

test('A paused room takes resume and leave, and refuses input and pause', () => {
  assert.equal(accepts('paused', 'resume', true), true)
  assert.equal(accepts('paused', 'leave', true), true)
  assert.equal(accepts('paused', 'input', true), false)
  assert.equal(accepts('paused', 'pause', true), false)
})

test('A settled result takes rematch and leave only', () => {
  assert.equal(accepts('result', 'rematch', true), true)
  assert.equal(accepts('result', 'leave', true), true)
  for (const type of ['begin', 'pause', 'resume', 'input'])
    assert.equal(accepts('result', type, true), false, type)
})

test('Seat commands are refused while a seat is disconnected, but leave and rematch are not', () => {
  assert.equal(accepts('playing', 'input', false), false)
  assert.equal(accepts('playing', 'pause', false), false)
  assert.equal(accepts('paused', 'resume', false), false)
  assert.equal(accepts('introducing', 'begin', false), false)
  assert.equal(accepts('playing', 'leave', false), true)
  assert.equal(accepts('result', 'rematch', false), true)
})

test('A room moves only along the phase edges of its lifecycle', () => {
  for (const [from, to] of [
    ['introducing', 'playing'],
    ['playing', 'paused'],
    ['playing', 'result'],
    ['paused', 'playing'],
    ['paused', 'introducing'],
    ['paused', 'result'],
    ['result', 'introducing'],
  ])
    assert.equal(canMove(from, to), true, from + ' to ' + to)
  for (const [from, to] of [
    ['introducing', 'paused'],
    ['introducing', 'result'],
    ['playing', 'introducing'],
    ['result', 'playing'],
    ['result', 'paused'],
  ])
    assert.equal(canMove(from, to), false, from + ' to ' + to)
})

test('enter refuses a phase change the table does not allow and keeps the phase', () => {
  const live = { phase: 'result' }
  assert.throws(() => enter(live, 'playing'), /result to playing/)
  assert.equal(live.phase, 'result')
  enter(live, 'introducing')
  assert.equal(live.phase, 'introducing')
})
