import test from 'node:test'
import assert from 'node:assert/strict'
import { isHidingTile } from '../shared/domain/grid.ts'

test('hiding furniture counts whether the tile is its first or second cell', () => {
  for (const code of [5, 6, 7, 12, 16]) {
    assert.equal(isHidingTile(code), true)
    assert.equal(isHidingTile(-code), true)
  }
})

test('other furniture, walls and empty cells do not count as hiding tiles', () => {
  for (const code of [0, 1, 2, 3, 4, 8, 9, 10, 11, 13, 14, 15, -8, -14]) {
    assert.equal(isHidingTile(code), false)
  }
})
