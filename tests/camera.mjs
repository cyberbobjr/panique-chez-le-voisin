import { test } from 'node:test'
import assert from 'node:assert/strict'
import { framing, cameraOffset } from '../frontend/adapters/browser/camera.ts'
test('tablet camera follows both axes without leaving the map, Plan fits all cells', () => {
  for (const [w, h] of [
    [320, 400],
    [768, 745],
    [1080, 330],
    [580, 290],
    [1024, 485],
    [2048, 1300],
  ]) {
    for (const overview of [true, false]) {
      const f = framing(w, h, true, overview)
      assert.ok(f.width <= w && f.height <= h)
      if (overview) {
        assert.ok(Math.abs(f.board - f.width) < 0.001)
        assert.ok(Math.abs(f.scale * 15 - f.height) < 0.001)
      }
      for (const [count, frame] of [
        [27, f.width],
        [15, f.height],
      ])
        for (let n = 1; n < count - 1; n++) {
          const p = (n + 0.5) * f.scale
          const offset = cameraOffset(count * f.scale, frame, p)
          assert.ok(offset >= 0 && offset + frame <= count * f.scale + 0.01)
          assert.ok(p - offset >= f.scale && p - offset <= frame - f.scale)
        }
    }
  }
})
