import { traps } from './catalog.generated.ts'
import { cell, distance, pos, W, H, start, paths, neighbors } from './grid.ts'
import { props, type Props } from './mischief.ts'
import {
  Power,
  legacyDraw as powerIds,
  coinsPerFloor,
  type Pickup,
} from './supplies.ts'

export type Floor = {
  fun: Props
  tvSpots: number[]
  tiles: number[]
  rooms: number[]
  items: Map<number, Pickup>
  vents: [number, number]
  chest: number
  key: number
  unlocked: boolean
  webs: Set<number>
  banana: number
  peels: Set<number>
  up: number
  down: number
}

export function generateFloor(
  random: (limit: number) => number,
  difficulty: number,
  secret: boolean,
  seed: number,
  down = cell(1, 13),
  webCount: number = traps.web.baseCount,
): Floor {
  const tiles = Array(W * H).fill(0),
    rooms = tiles.slice(),
    items = new Map<number, Pickup>()
  const xs = [0, 7 + random(4), 16 + random(4), 26],
    ys = [0, 5 + random(2), 10, 14]
  const up = cell(down % W < 13 ? 25 : 1, random(2) ? 1 : 13)
  const reserved = [up, down, start, cell(2, 2), cell(23, 2), cell(13, 12)]
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (xs.includes(x) || ys.includes(y)) tiles[cell(x, y)] = 1
  // Keep linked rooms together. Mirror the plan between floors.
  const plan = [
    [5, 8, 4],
    [7, 6, 10],
    [3, 2, 9],
  ]
  if (random(2)) for (const row of plan) row.reverse()
  if (random(2)) {
    // Swap the kitchen and dining room, keeping the entrance below the lounge.
    const column = plan[0].indexOf(4)
    plan[0][column] = 10
    plan[1][column] = 4
    plan[2].reverse()
  }
  const areas = []
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 3; i++) {
      const left = xs[i] + 1,
        top = ys[j] + 1,
        right = xs[i + 1] - 1,
        bottom = ys[j + 1] - 1
      const kind = plan[j][i]
      const door = (n: number, stride: number, len: number) => {
        const first = n + stride * random(len - 1)
        tiles[first] = tiles[first + stride] = 0
      }
      if (i) door(cell(left - 1, top), W, bottom - top + 1)
      if (j) door(cell(left, top - 1), 1, right - left + 1)
      for (let y = top; y <= bottom; y++)
        for (let x = left; x <= right; x++) rooms[cell(x, y)] = kind
      areas.push({ left, top, right, bottom, kind })
    }
  // Reserve both lanes at every doorway, including doors into the next room.
  const blocked = new Set(reserved)
  for (let n = 0; n < tiles.length; n++)
    if (!tiles[n] && !rooms[n]) {
      for (const d of neighbors) blocked.add(n + d)
    }
  for (const { left, top, right, bottom, kind } of areas) {
    const center = Math.floor((left + right - 1) / 2)
    const mid = Math.floor((top + bottom) / 2)
    const wall: number[] = [],
      corners: number[] = []
    for (const y of [top, bottom]) {
      for (const x of [left, right]) corners.push(cell(x, y))
      for (let x = left; x <= right; x++) wall.push(cell(x, y))
    }
    wall.sort((a, b) => Math.abs((a % W) - center) - Math.abs((b % W) - center))
    const place = (id: number, spots: number[]) => {
      const wide = (id >= 5 && id <= 10) || id === 14
      for (const n of spots) {
        const footprint = wide ? [n, n + 1] : [n]
        if (
          footprint.some((k) => rooms[k] !== kind || tiles[k] || blocked.has(k))
        )
          continue
        if (
          id !== 10 &&
          footprint.some(
            (k) =>
              tiles[k - W] !== 1 &&
              tiles[k + W] !== 1 &&
              tiles[k - 1] !== 1 &&
              tiles[k + 1] !== 1,
          )
        )
          continue
        tiles[n] = id
        if (wide) tiles[n + 1] = -id
        const reachable = paths(tiles, start)
        if (!tiles.some((v, i) => !v && reachable[i] < 0)) return n
        for (const k of footprint) tiles[k] = 0
      }
      return -1
    }
    const beside = (n: number) => (n < 0 ? [] : [n + 2, n - 1])
    const opposite = (n: number) =>
      n < 0 ? wall : wall.filter((k) => Math.floor(k / W) !== Math.floor(n / W))
    switch (kind) {
      case 5: {
        // Bed, bedside lamp and wardrobe
        const bed = place(5, [...corners, ...wall])
        place(11, beside(bed))
        place(7, opposite(bed))
        break
      }
      case 6: {
        // Sofa faces a television
        const sofa = place(6, wall)
        place(
          14,
          opposite(sofa).sort(
            (a, b) =>
              Math.abs((a % W) - (sofa % W)) - Math.abs((b % W) - (sofa % W)),
          ),
        )
        place(11, beside(sofa))
        break
      }
      case 4: {
        // Stove, worktop, sink, fridge
        const stove = place(4, wall)
        place(12, beside(stove).concat(wall))
        place(13, [...corners, ...wall])
        place(15, beside(stove))
        break
      }
      case 8: {
        const bath = place(8, wall)
        place(12, opposite(bath))
        place(16, [...corners, ...wall])
        break
      }
      case 10:
        place(
          10,
          Array.from({ length: right - left }, (_, k) =>
            cell(left + k, mid),
          ).sort(
            (a, b) => Math.abs((a % W) - center) - Math.abs((b % W) - center),
          ),
        )
        place(15, corners)
        break
      case 9: {
        const desk = place(9, wall)
        place(11, beside(desk))
        place(3, corners)
        break
      }
      case 3: {
        const shelf = place(3, wall)
        if (shelf >= 0) place(3, [shelf + 1, shelf - 1])
        place(17, opposite(shelf))
        break
      }
      case 7:
        place(7, wall)
        place(17, corners)
        break
      case 2:
        place(17, wall)
        place(2, corners)
        break
    }
    if (kind !== 4 && kind !== 8) place(2, corners.slice().reverse())
  }
  const access = paths(tiles, start)
  const free = tiles.flatMap((v, n) =>
    v || !rooms[n] || reserved.includes(n) || access[n] < 0 ? [] : [n],
  )
  const bonuses = Array.from(
    { length: 6 - difficulty * 2 },
    (_, i) => powerIds[i % 4],
  )
  if (difficulty === 2) {
    const first = random(4)
    bonuses.splice(0, 2, powerIds[first], powerIds[(first + 1 + random(3)) % 4])
  }
  for (const item of [
    ...Array<Pickup>(coinsPerFloor).fill('coin'),
    ...bonuses,
    Power.feather,
  ])
    items.set(free.splice(random(free.length), 1)[0], item)
  // Floor objects occupy distinct walkable squares away from stairs.
  const options = free.filter((n) =>
    [up, down, start].every((m) => distance(pos(n), pos(m)) > 1.5),
  )
  const take = (accept: (n: number) => boolean = () => true) => {
    const candidates = options.filter(accept)
    const pool = candidates.length ? candidates : options
    const n = pool[random(pool.length)]
    options.splice(options.indexOf(n), 1)
    return n
  }
  const a = take((n) => n % W < 9)
  const b = take((n) => n % W > 17 && rooms[n] !== rooms[a])
  const chest = take()
  const key = take(
    (n) => rooms[n] !== rooms[chest] && distance(pos(n), pos(chest)) > 8,
  )
  const banana = take()
  const webs = new Set(
    Array.from({ length: webCount + difficulty }, () => take()),
  )
  const tv = tiles.indexOf(14)
  const tvSpots =
    tv < 0
      ? []
      : [tv - W, tv + W, tv - W + 1, tv + W + 1, tv - 1, tv + 2].filter(
          (n) => tiles[n] === 0,
        )
  const doors = tiles.flatMap((v, n) => (!v && !rooms[n] ? [n] : []))
  const spare = options.filter(
    (n) =>
      !tvSpots.includes(n) &&
      !neighbors.some((d) =>
        [5, 6, 7, 12, 16].includes(Math.abs(tiles[n + d])),
      ),
  )
  return {
    tvSpots,
    fun: props(
      spare.length >= 7 ? spare : options,
      doors,
      W,
      secret,
      seed + down,
    ),
    tiles,
    rooms,
    items,
    up,
    down,
    vents: [a, b],
    chest,
    key,
    banana,
    webs,
    peels: new Set(),
    unlocked: false,
  }
}
