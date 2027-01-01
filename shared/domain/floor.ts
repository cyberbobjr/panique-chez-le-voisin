import { traps } from './catalog.generated.ts'
import {
  cell,
  distance,
  isHidingTile,
  pos,
  W,
  H,
  start,
  paths,
  neighbors,
  type Point,
} from './grid.ts'
import { nextState } from './random.ts'
import {
  Power,
  legacyDraw as powerIds,
  coinsPerFloor,
  type Pickup,
} from './supplies.ts'
import { RoomKind, Tile } from './tiles.ts'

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

type Random = (limit: number) => number
type Area = {
  left: number
  top: number
  right: number
  bottom: number
  kind: RoomKind
}

// Wide furniture occupies two cells side by side.
const wideTiles: number[] = [
  Tile.bed,
  Tile.sofa,
  Tile.wardrobe,
  Tile.bath,
  Tile.desk,
  Tile.table,
  Tile.tv,
]

// Walls follow the grid lines. Rooms are the cells between them.
function drawWalls(tiles: number[], xs: number[], ys: number[]) {
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (xs.includes(x) || ys.includes(y)) tiles[cell(x, y)] = Tile.wall
}

// Opens one doorway per shared wall, drawing its position at random.
function carveRooms(
  random: Random,
  tiles: number[],
  rooms: number[],
  xs: number[],
  ys: number[],
): Area[] {
  // Keep linked rooms together. Mirror the plan between floors.
  const plan: RoomKind[][] = [
    [RoomKind.bedroom, RoomKind.bathroom, RoomKind.kitchen],
    [RoomKind.closet, RoomKind.lounge, RoomKind.dining],
    [RoomKind.library, RoomKind.hall, RoomKind.study],
  ]
  if (random(2)) for (const row of plan) row.reverse()
  if (random(2)) {
    // Swap the kitchen and dining room, keeping the entrance below the lounge.
    const column = plan[0].indexOf(RoomKind.kitchen)
    plan[0][column] = RoomKind.dining
    plan[1][column] = RoomKind.kitchen
    plan[2].reverse()
  }
  const areas: Area[] = []
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 3; i++) {
      const left = xs[i] + 1,
        top = ys[j] + 1,
        right = xs[i + 1] - 1,
        bottom = ys[j + 1] - 1
      const kind = plan[j][i]
      const door = (n: number, stride: number, len: number) => {
        const first = n + stride * random(len - 1)
        tiles[first] = tiles[first + stride] = Tile.empty
      }
      if (i) door(cell(left - 1, top), W, bottom - top + 1)
      if (j) door(cell(left, top - 1), 1, right - left + 1)
      for (let y = top; y <= bottom; y++)
        for (let x = left; x <= right; x++) rooms[cell(x, y)] = kind
      areas.push({ left, top, right, bottom, kind })
    }
  return areas
}

// Reserve both lanes at every doorway, including doors into the next room.
function reservedLanes(tiles: number[], rooms: number[], reserved: number[]) {
  const blocked = new Set(reserved)
  for (let n = 0; n < tiles.length; n++)
    if (!tiles[n] && !rooms[n]) {
      for (const d of neighbors) blocked.add(n + d)
    }
  return blocked
}

type Placer = (id: Tile, spots: number[]) => number

// Returns the first spot where the piece fits and the floor stays reachable.
// Returns -1 when no spot fits.
function placer(
  tiles: number[],
  rooms: number[],
  blocked: Set<number>,
  kind: RoomKind,
): Placer {
  return (id, spots) => {
    const wide = wideTiles.includes(id)
    for (const n of spots) {
      const footprint = wide ? [n, n + 1] : [n]
      if (
        footprint.some((k) => rooms[k] !== kind || tiles[k] || blocked.has(k))
      )
        continue
      if (
        id !== Tile.table &&
        footprint.some(
          (k) =>
            tiles[k - W] !== Tile.wall &&
            tiles[k + W] !== Tile.wall &&
            tiles[k - 1] !== Tile.wall &&
            tiles[k + 1] !== Tile.wall,
        )
      )
        continue
      tiles[n] = id
      if (wide) tiles[n + 1] = -id
      const reachable = paths(tiles, start)
      if (!tiles.some((v, i) => !v && reachable[i] < 0)) return n
      for (const k of footprint) tiles[k] = Tile.empty
    }
    return -1
  }
}

// Each room kind has its own recipe. Earlier pieces anchor later ones.
function furnishRoom(area: Area, place: Placer, wall: number[]) {
  const { left, top, right, bottom, kind } = area
  const center = Math.floor((left + right - 1) / 2)
  const mid = Math.floor((top + bottom) / 2)
  const corners: number[] = []
  for (const y of [top, bottom])
    for (const x of [left, right]) corners.push(cell(x, y))
  const beside = (n: number) => (n < 0 ? [] : [n + 2, n - 1])
  const opposite = (n: number) =>
    n < 0 ? wall : wall.filter((k) => Math.floor(k / W) !== Math.floor(n / W))
  switch (kind) {
    case RoomKind.bedroom: {
      // Bed, bedside lamp and wardrobe
      const bed = place(Tile.bed, [...corners, ...wall])
      place(Tile.lamp, beside(bed))
      place(Tile.wardrobe, opposite(bed))
      break
    }
    case RoomKind.lounge: {
      // Sofa faces a television
      const sofa = place(Tile.sofa, wall)
      place(
        Tile.tv,
        opposite(sofa).sort(
          (a, b) =>
            Math.abs((a % W) - (sofa % W)) - Math.abs((b % W) - (sofa % W)),
        ),
      )
      place(Tile.lamp, beside(sofa))
      break
    }
    case RoomKind.kitchen: {
      // Stove, worktop, sink, fridge
      const stove = place(Tile.stove, wall)
      place(Tile.sink, beside(stove).concat(wall))
      place(Tile.fridge, [...corners, ...wall])
      place(Tile.counter, beside(stove))
      break
    }
    case RoomKind.bathroom: {
      const bath = place(Tile.bath, wall)
      place(Tile.sink, opposite(bath))
      place(Tile.toilet, [...corners, ...wall])
      break
    }
    case RoomKind.dining:
      place(
        Tile.table,
        Array.from({ length: right - left }, (_, k) =>
          cell(left + k, mid),
        ).sort(
          (a, b) => Math.abs((a % W) - center) - Math.abs((b % W) - center),
        ),
      )
      place(Tile.counter, corners)
      break
    case RoomKind.study: {
      const desk = place(Tile.desk, wall)
      place(Tile.lamp, beside(desk))
      place(Tile.shelf, corners)
      break
    }
    case RoomKind.library: {
      const shelf = place(Tile.shelf, wall)
      if (shelf >= 0) place(Tile.shelf, [shelf + 1, shelf - 1])
      place(Tile.cabinet, opposite(shelf))
      break
    }
    case RoomKind.closet:
      place(Tile.wardrobe, wall)
      place(Tile.cabinet, corners)
      break
    case RoomKind.hall:
      place(Tile.cabinet, wall)
      place(Tile.plant, corners)
      break
  }
  if (kind !== RoomKind.kitchen && kind !== RoomKind.bathroom)
    place(Tile.plant, corners.slice().reverse())
}

// Wall cells nearest the room's centre are tried first.
function furnish(
  area: Area,
  tiles: number[],
  rooms: number[],
  blocked: Set<number>,
) {
  const { left, top, right, bottom, kind } = area
  const center = Math.floor((left + right - 1) / 2)
  const wall: number[] = []
  for (const y of [top, bottom])
    for (let x = left; x <= right; x++) wall.push(cell(x, y))
  wall.sort((a, b) => Math.abs((a % W) - center) - Math.abs((b % W) - center))
  const place = placer(tiles, rooms, blocked, kind)
  furnishRoom(area, place, wall)
}

// Spreads coins, bonuses and the feather over distinct free squares.
function scatterItems(
  items: Map<number, Pickup>,
  free: number[],
  random: Random,
  difficulty: number,
) {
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
}

// Takes squares from `options` in order: vents, chest, key, banana, then webs.
function placeObjects(
  options: number[],
  rooms: number[],
  random: Random,
  webCount: number,
  difficulty: number,
): Pick<Floor, 'vents' | 'chest' | 'key' | 'banana' | 'webs'> {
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
  return { vents: [a, b], chest, key, banana, webs }
}

// Squares around the television that a sofa-side guest may use.
function tvSpotsOf(tiles: number[]) {
  const tv = tiles.indexOf(Tile.tv)
  return tv < 0
    ? []
    : [tv - W, tv + W, tv - W + 1, tv + W + 1, tv - 1, tv + 2].filter(
        (n) => tiles[n] === Tile.empty,
      )
}

export function generateFloor(
  random: Random,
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
  drawWalls(tiles, xs, ys)
  const areas = carveRooms(random, tiles, rooms, xs, ys)
  const blocked = reservedLanes(tiles, rooms, reserved)
  for (const area of areas) furnish(area, tiles, rooms, blocked)
  const access = paths(tiles, start)
  const free = tiles.flatMap((v, n) =>
    v || !rooms[n] || reserved.includes(n) || access[n] < 0 ? [] : [n],
  )
  scatterItems(items, free, random, difficulty)
  // Floor objects occupy distinct walkable squares away from stairs.
  const options = free.filter((n) =>
    [up, down, start].every((m) => distance(pos(n), pos(m)) > 1.5),
  )
  const objects = placeObjects(options, rooms, random, webCount, difficulty)
  const tvSpots = tvSpotsOf(tiles)
  const doors = tiles.flatMap((v, n) => (!v && !rooms[n] ? [n] : []))
  const spare = options.filter(
    (n) =>
      !tvSpots.includes(n) &&
      !neighbors.some((d) => isHidingTile(tiles[n + d])),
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
    vents: objects.vents,
    chest: objects.chest,
    key: objects.key,
    banana: objects.banana,
    webs: objects.webs,
    peels: new Set(),
    unlocked: false,
  }
}

// Choose among unused squares without consuming the generator's random stream.
function props(
  free: number[],
  doors: number[],
  width: number,
  secret: boolean,
  seed: number,
) {
  const take = () => {
    seed = nextState(seed)
    return free.splice(seed % free.length, 1)[0]
  }
  const door = doors[seed % doors.length]
  const mate = [1, -1, width, -width]
    .map((d) => door + d)
    .find((n) => doors.includes(n))!
  const tv = take()
  const alarm = take()
  // Keep the 1.6.0 draw order so existing seeds still place every other prop correctly.
  take()
  return {
    tv,
    alarm,
    box: take(),
    toy: take(),
    soap: take(),
    gold: secret ? take() : -1,
    door,
    mate,
    screen: 0,
    ring: 0,
    closed: 0,
    decoy: -1,
    puddle: -1,
    bubbles: 0,
    victims: 0,
  }
}
export type Props = ReturnType<typeof props>

// One bounded flood per observer, only if a candidate is within the radius.
export function nearby(f: Floor, a: Point, radius: number) {
  let reachable: Set<number> | undefined
  return (b: Point) => {
    if (distance(a, b) > radius) return false
    if (!reachable) {
      const origin = cell(a.x, a.y)
      const queue = [origin]
      reachable = new Set(queue)
      let head = 0
      for (let i = 0; i < radius; i++) {
        const end = queue.length
        while (head < end) {
          const n = queue[head++]
          for (const m of [n - 1, n + 1, n - W, n + W]) {
            if (f.tiles[m] !== Tile.empty || reachable.has(m)) continue
            if (f.fun.closed && (m === f.fun.door || m === f.fun.mate)) continue
            reachable.add(m)
            queue.push(m)
          }
        }
      }
    }
    return reachable.has(cell(b.x, b.y))
  }
}
