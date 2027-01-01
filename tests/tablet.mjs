import test from 'node:test'
import assert from 'node:assert/strict'
import { joystick } from '../frontend/adapters/browser/joystick.ts'
import { Game } from '../shared/domain/game.ts'
import { Profile, costumes } from '../shared/domain/profile.ts'
import { encode, decode } from '../frontend/application/snapshot.ts'
test('thumb jitter, quiet first step, sprint and release', () => {
  for (const r of [22, 40, 80]) {
    const g = new Game({ difficulty: 0, seed: 12 })
    const x = g.p.x
    for (const d of [0, 1, 2, 3, 10, 12, 30, 60, 0]) {
      const input = joystick(d, 0, r)
      const start = g.p.x
      g.tick(1 / 60, input.x, input.y)
      if (d <= 2) assert.equal(g.p.x, start)
      else if (d <= 12) {
        assert.ok(g.p.x > start)
        assert.ok(g.quiet)
      } else {
        assert.equal(input.x, 1)
        assert.equal(g.quiet, false)
      }
    }
    assert.ok(g.p.x > x)
    const diagonal = joystick(-50, 50, r)
    assert.ok(diagonal.x < 0 && diagonal.y > 0)
    assert.ok(Math.abs(Math.hypot(diagonal.x, diagonal.y) - 1) < 1e-8)
  }
})
test('new outfits can be bought once and survive reload and resume', () => {
  const p = new Profile()
  for (let id = 5; id < costumes.length; id++) {
    p.coins = costumes[id].price
    assert.ok(p.equip(id))
    assert.equal(p.coins, 0)
    const restored = new Profile(JSON.stringify(p))
    assert.equal(restored.equipped, id)
    assert.ok(restored.equip(id))
    const g = new Game({ difficulty: 1, seed: 13 })
    g.costume = id
    assert.equal(decode(encode(g)).costume, id)
  }
})
