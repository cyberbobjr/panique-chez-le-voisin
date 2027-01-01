import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, start } from '../shared/domain/game.ts'
import { GameMode } from '../shared/domain/modes.ts'
import {
  houseDifficulty,
  placePatrols,
} from '../shared/domain/house-factory.ts'
import { walkSpeed } from '../shared/domain/player-movement.ts'
import { at, distance, pos } from '../shared/domain/grid.ts'

test('a challenge round sets the house difficulty from the round pair, capped at three floors', () => {
  assert.equal(houseDifficulty(GameMode.Challenge, 1), 0)
  assert.equal(houseDifficulty(GameMode.Challenge, 4), 1)
  assert.equal(houseDifficulty(GameMode.Challenge, 6), 2)
  assert.equal(houseDifficulty(GameMode.Challenge, 20), 2)
})

test('a fixed mode uses its own number, except Surprises which starts at difficulty one', () => {
  assert.equal(houseDifficulty(GameMode.Easy, 0), 0)
  assert.equal(houseDifficulty(GameMode.Hard, 0), 2)
  assert.equal(houseDifficulty(GameMode.Surprises, 0), 1)
})

test('one patrol keeps a single owner and two patrols start on opposite sides', () => {
  const g = new Game({ difficulty: 0, seed: 7 })
  const one = placePatrols(1, g.floors[0].tiles, g.p)
  assert.equal(one.length, 1)

  const two = placePatrols(2, g.floors[0].tiles, g.p)
  assert.deepEqual(
    two.map((o) => o.second),
    [false, true],
  )
})

test('extra patrols stand on walkable cells more than seven tiles from the start', () => {
  const g = new Game({ difficulty: 0, seed: 7 })
  const tiles = g.floors[0].tiles
  const owners = placePatrols(4, tiles, g.p)
  assert.equal(owners.length, 4)
  for (const o of owners.slice(2)) {
    assert.equal(tiles[at(o.enemy)], 0)
    assert.ok(distance(o.enemy, pos(start)) > 7)
  }
})

test('walking is slowest by default, and the box or a slow floor change the speed', () => {
  const g = new Game({ difficulty: 0, seed: 7 })
  assert.equal(walkSpeed(g), 4.3)

  g.slow = 1
  assert.equal(walkSpeed(g), g.items.floor.speed)

  g.kit.box = true
  assert.equal(walkSpeed(g), g.items.box.speed)
})
