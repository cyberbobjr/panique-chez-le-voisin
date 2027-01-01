import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  coinStatus,
  floorLabel,
  hintText,
  timerUrgency,
} from '../frontend/adapters/browser/hud-labels.ts'

// Stub translator: returns the key so the chosen branch is visible in the output.
const tr = (key) => key

const calm = {
  hidden: false,
  chased: false,
  heard: false,
  quiet: false,
  moving: true,
  elapsed: 10,
  round: 0,
  points: 0,
}

test('timer turns urgent in the last 30 seconds and warn in the last minute', () => {
  assert.equal(timerUrgency(30), 'urgent')
  assert.equal(timerUrgency(31), 'warn')
  assert.equal(timerUrgency(60), 'warn')
  assert.equal(timerUrgency(61), '')
})

test('coin status names the change, the last coin, or the remaining count', () => {
  assert.equal(coinStatus(0, tr), 'floor.change')
  assert.equal(coinStatus(1, tr), 'floor.lastCoin')
  assert.equal(coinStatus(4, tr), '4 floor.coins')
})

test('floor label in a house uses a short house title on narrow screens', () => {
  assert.equal(
    floorLabel(3, 2, 400, tr),
    'house.title'[0] + 3 + ' · ' + 'floor.title'[0] + 2,
  )
  assert.equal(floorLabel(3, 0, 800, tr), 'house.title 3 · floor.short')
})

test('floor label outside a house names the floor, or the ground on wide screens', () => {
  assert.equal(floorLabel(0, 2, 400, tr), 'floor.title 2')
  assert.equal(floorLabel(0, 0, 800, tr), 'floor.ground')
  assert.equal(floorLabel(0, 0, 720, tr), 'floor.short')
})

test('hint shows the hidden state before the chase and the action prompt', () => {
  const hidden = { ...calm, hidden: true, chased: true }
  assert.equal(hintText(hidden, 'act', false, 'st', tr), 'hud.hidden')
  assert.equal(hintText({ ...calm, chased: true }, 'act', false, 'st', tr), 'hud.run')
  assert.equal(hintText(calm, 'open', false, 'st', tr), 'hud.space · open')
  assert.equal(hintText(calm, 'open', true, 'st', tr), 'st')
})

test('hint explains a heard or quiet player before the idle prompts', () => {
  assert.equal(hintText({ ...calm, heard: true }, '', false, 'st', tr), 'hud.heard')
  assert.equal(hintText({ ...calm, quiet: true }, '', false, 'st', tr), 'hud.quiet')
  const still = { ...calm, moving: false, elapsed: 2 }
  assert.equal(hintText(still, '', false, 'st', tr), 'hud.keys')
  assert.equal(hintText(still, '', true, 'st', tr), 'hud.move')
})

test('hint falls back to the score in a house, then to the coin status', () => {
  const inHouse = { ...calm, round: 2, points: 30, elapsed: 20 }
  assert.equal(hintText(inHouse, '', false, 'st', tr), '30 score.short · st')
  assert.equal(hintText({ ...calm, elapsed: 20 }, '', false, 'st', tr), 'st')
})
