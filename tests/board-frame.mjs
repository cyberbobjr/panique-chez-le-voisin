import { test } from 'node:test'
import assert from 'node:assert/strict'
import { framing } from '../frontend/adapters/browser/camera.ts'
import { trackOffsets } from '../frontend/adapters/browser/board-frame.ts'

test('the view starts at the top left corner when the player stands there', () => {
  const camera = framing(400, 300, false, false)
  assert.deepEqual(trackOffsets(camera, { x: 0, y: 0 }), { shift: '0px', rise: '0px' })
})

test('the view follows the player to the far corner without leaving the board', () => {
  const camera = framing(400, 300, false, false)
  const far = trackOffsets(camera, { x: 26 * 28, y: 14 * 28 })
  const shift = -parseFloat(far.shift)
  const rise = -parseFloat(far.rise)
  assert.ok(shift + camera.width <= camera.board + 0.001)
  assert.ok(rise + camera.height <= 15 * camera.scale + 0.001)
})
