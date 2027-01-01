import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createSprites } from '../frontend/adapters/browser/sprites.ts'

function atlas(width, height) {
  const context = { clearRect() {}, save() {}, restore() {}, translate() {} }
  return { width, height, getContext: () => context }
}

test('bake packs sprites along a row and starts a new row when the atlas is full', () => {
  const sprites = createSprites(atlas(30, 100))
  const paint = () => {}
  sprites.bake('a', 10, 10, paint)
  sprites.bake('b', 10, 8, paint)
  sprites.bake('c', 10, 6, paint)
  assert.deepEqual(sprites.frame('a'), { x: 2, y: 2, w: 10, h: 10 })
  assert.deepEqual(sprites.frame('b'), { x: 16, y: 2, w: 10, h: 8 })
  assert.deepEqual(sprites.frame('c'), { x: 2, y: 16, w: 10, h: 6 })
})

test('bake keeps the first frame of a key and ignores repeated keys', () => {
  const sprites = createSprites(atlas(100, 100))
  sprites.bake('coin', 10, 10, () => {})
  sprites.takeDirty()
  sprites.bake('coin', 40, 40, () => {})
  assert.deepEqual(sprites.frame('coin'), { x: 2, y: 2, w: 10, h: 10 })
  assert.equal(sprites.takeDirty(), false)
})

test('takeDirty reports a bake once and then clears the flag', () => {
  const sprites = createSprites(atlas(100, 100))
  assert.equal(sprites.takeDirty(), false)
  sprites.bake('x', 10, 10, () => {})
  assert.equal(sprites.takeDirty(), true)
  assert.equal(sprites.takeDirty(), false)
})

test('bake refuses a sprite when no atlas row can hold it', () => {
  const sprites = createSprites(atlas(20, 20))
  assert.throws(() => sprites.bake('big', 10, 30, () => {}), /Atlas plein/)
})
