import { test } from 'node:test'
import assert from 'node:assert/strict'
import { musicCue } from '../frontend/adapters/browser/audio-controller.ts'

const calm = { chased: false, hidden: false }

test('the menu plays its own track and gameplay plays while nobody chases', () => {
  assert.equal(musicCue({ muted: false, hidden: false, state: 'menu', paused: false }), 'menu')
  assert.equal(
    musicCue({ muted: false, hidden: false, state: 'play', paused: false, game: calm }),
    'gameplay',
  )
})

test('a chase switches the track unless the player is hidden', () => {
  const chased = { chased: true, hidden: false }
  const hidden = { chased: true, hidden: true }
  assert.equal(musicCue({ muted: false, hidden: false, state: 'play', paused: false, game: chased }), 'chase')
  assert.equal(musicCue({ muted: false, hidden: false, state: 'play', paused: false, game: hidden }), 'gameplay')
})

test('music stops when muted, in a hidden tab, paused, finished or during a paused duo', () => {
  const silent = [
    { muted: true, hidden: false, state: 'menu', paused: false },
    { muted: false, hidden: true, state: 'menu', paused: false },
    { muted: false, hidden: false, state: 'pause', paused: false, game: calm },
    { muted: false, hidden: false, state: 'end', paused: false, game: calm },
    { muted: false, hidden: false, state: 'play', paused: true, game: calm },
  ]
  for (const situation of silent) assert.equal(musicCue(situation), null)
})
