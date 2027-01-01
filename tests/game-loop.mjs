import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGameLoop, frameSeconds } from '../frontend/adapters/browser/game-loop.ts'

function fakeFrames() {
  const queue = []
  return {
    schedule: (callback) => queue.push(callback),
    run(now) {
      const callback = queue.shift()
      callback(now)
      return queue.length
    },
  }
}

test('frame time is capped at half a second so a background tab cannot jump the game', () => {
  assert.equal(frameSeconds(0, 100), 0.1)
  assert.equal(frameSeconds(1000, 60000), 0.5)
})

test('the loop steps only while the game runs but keeps scheduling frames', () => {
  const frames = fakeFrames()
  let playing = false
  const steps = []
  const loop = createGameLoop(
    { clock: () => 0, schedule: frames.schedule },
    { isPlaying: () => playing, step: (now, dt) => steps.push([now, dt]) },
  )
  loop.start()
  frames.run(16)
  assert.deepEqual(steps, [])
  playing = true
  frames.run(32)
  assert.deepEqual(steps, [[32, 0.016]])
})

test('restarting the clock measures the next frame from the restart time', () => {
  const frames = fakeFrames()
  let clock = 500
  const steps = []
  const loop = createGameLoop(
    { clock: () => clock, schedule: frames.schedule },
    { isPlaying: () => true, step: (now, dt) => steps.push(dt) },
  )
  loop.start()
  loop.restart()
  frames.run(600)
  assert.deepEqual(steps, [0.1])
})
