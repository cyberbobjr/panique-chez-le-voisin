import test from 'node:test'
import assert from 'node:assert/strict'
import { RoomKind, Tile } from '../shared/domain/tiles.ts'

test('tile codes keep the values stored in saved floors', () => {
  assert.deepEqual(Tile, {
    empty: 0,
    wall: 1,
    plant: 2,
    shelf: 3,
    stove: 4,
    bed: 5,
    sofa: 6,
    wardrobe: 7,
    bath: 8,
    desk: 9,
    table: 10,
    lamp: 11,
    sink: 12,
    fridge: 13,
    tv: 14,
    counter: 15,
    toilet: 16,
    cabinet: 17,
  })
})

test('room kinds keep the values stored in saved floors', () => {
  assert.deepEqual(RoomKind, {
    hall: 2,
    library: 3,
    kitchen: 4,
    bedroom: 5,
    lounge: 6,
    closet: 7,
    bathroom: 8,
    study: 9,
    dining: 10,
  })
})
