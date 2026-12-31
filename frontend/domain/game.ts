import {
  advanceProps,
  drop,
  newFeats,
  perform,
  props,
  soaped,
  trick,
  type Props,
} from './mischief.ts'
import { defaults, modeFor, stageFor } from './rules.ts'
import type { Rules } from './rules.ts'
import { cast, type Kind } from './neighbors.ts'
import {
  addDog,
  advanceNeighborhood,
  alert,
  asleep,
  award,
  behavior,
  canFeed,
  collecting,
  feed,
  intervention,
  leaveTraces,
  leaving,
  newNeighborhood,
  newSpecial,
  pace,
  rest,
  track,
} from './behavior.ts'
export const W = 27,
  H = 15,
  start = 13 * W + 13
export const icons = ['⚡', '🕶️', '🧲', '⏰', '🪶']
export const cell = (x: number, y: number) => Math.floor(y) * W + Math.floor(x)
export const pos = (n: number) => ({
  x: (n % W) + 0.5,
  y: Math.floor(n / W) + 0.5,
})
type Point = ReturnType<typeof pos>
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const at = (p: Point) => cell(p.x, p.y)
const neighbors = [1, -1, W, -W]
export type Floor = {
  fun: Props
  tvSpots: number[]
  tiles: number[]
  rooms: number[]
  items: Map<number, string>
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
export function paths(tiles: number[], to: number) {
  const queue = [to],
    prev = new Int16Array(W * H).fill(-1)
  prev[to] = to
  for (const n of queue)
    for (const d of neighbors) {
      const m = n + d
      if (tiles[m] === 0 && prev[m] === -1) {
        prev[m] = n
        queue.push(m)
      }
    }
  return prev
}
class Owner {
  kind: Kind = 'classic'
  special = newSpecial()
  enemy: Point
  angle: number
  target: number
  ez = 0
  goalZ = 0
  hunt = 0
  notice = 0
  heard = 0
  route?: Int16Array
  destination = -1
  waypoint = -1
  slip = 0
  second: boolean
  constructor(second = false) {
    this.second = second
    this.enemy = pos(cell(second ? 23 : 2, 2))
    this.angle = second ? Math.PI : 0
    this.target = cell(second ? 2 : 23, 2)
  }
}
export class Game {
  started = false
  wonRecorded = false
  feats = newFeats()
  neighborhood = newNeighborhood()
  kit = { box: false, toy: false, soap: false, treat: false }
  get secret() {
    return this.round > 0 && this.round % 5 === 0
  }
  night = false
  theme = 0
  animal = 0
  costume = 0
  bananas = 0
  slow = 0
  bonusCoins = 0
  onReward = (_event: string, _amount: number) => {}
  get beam() {
    return this.night ? 0.36 : 0.55
  }
  get sight() {
    return this.night ? 7 : 6
  }
  owners = [new Owner()]
  get chased() {
    return this.owners.some((o) => o.ez === this.z && o.hunt > 0)
  }
  get heard() {
    return this.owners.some((o) => o.ez === this.z && o.heard > 0)
  }
  hidingSpot = -1
  get focus() {
    return this.hidden ? pos(this.hidingSpot) : this.p
  }
  difficulty: number
  seed: number
  floors: Floor[] = []
  z = 0
  p = pos(start)
  score = 0
  readonly rules: Rules
  get duration() {
    return this.round
      ? stageFor(this.rules, this.round).seconds
      : modeFor(this.rules, this.difficulty).seconds
  }
  time: number
  speed = 0
  ghost = 0
  magnet = 0
  silence = 0
  flash = 0
  message = ''
  hidden = false
  facing = 1
  moving = false
  quiet = false
  pulse = 0
  round: number
  bank: number
  private stride = 0
  elapsed = 0
  result = ''
  grace = 0
  sound = (_name: string) => {}
  private randomState: number
  private random(n: number) {
    this.randomState = (Math.imul(1664525, this.randomState) + 1013904223) >>> 0
    return Math.floor((this.randomState / 4294967296) * n)
  }
  constructor(
    difficulty: number,
    seed = Math.floor(Math.random() * 4294967296),
    round = 1,
    bank = 0,
    rules = defaults,
    previous: Kind[] = [],
  ) {
    this.round = difficulty === 3 ? round : 0
    this.bank = bank
    this.rules = rules
    this.difficulty = this.round
      ? Math.min(2, Math.floor((round - 1) / 2))
      : difficulty
    this.time = this.duration
    this.seed = this.randomState = seed
    for (let i = 0; i <= this.difficulty; i++)
      this.floors.push(this.generate(this.floors[i - 1]?.up))
    this.placeOwners(
      this.round
        ? stageFor(rules, this.round).owners
        : modeFor(rules, this.difficulty).owners,
    )
    const kinds = cast(
      rules,
      this.difficulty,
      this.round,
      seed,
      this.owners.length,
      previous,
    )
    for (const [i, owner] of this.owners.entries()) {
      owner.kind = kinds[i]
      if (owner.kind === 'sleeper') owner.special.left = behavior.awake
    }
    if (kinds.includes('dog')) addDog(this)
  }
  private placeOwners(count: number) {
    if (count < 2) return
    this.owners.push(new Owner(true))
    // Spread extra patrols across walkable cells without consuming the map RNG.
    for (let i = 2; i < count; i++) {
      const o = new Owner(i % 2 === 1)
      let best = -1
      this.floor.tiles.forEach((tile, n) => {
        if (tile || distance(pos(n), this.p) <= 7) return
        const gap = Math.min(
          ...this.owners.map((other) => distance(other.enemy, pos(n))),
        )
        if (gap > best) {
          best = gap
          o.enemy = pos(n)
        }
      })
      o.target = at(this.owners[i - 2].enemy)
      this.owners.push(o)
    }
  }
  get residents() {
    const cast = new Set(this.owners.map((o) => o.kind))
    if (this.neighborhood.dog) cast.add('dog')
    return [...cast]
  }
  get beatPair() {
    return (
      this.result === 'Toutes les pièces !' &&
      new Set(this.owners.map((o) => o.kind)).size >= 2
    )
  }
  get points() {
    return this.bank + this.score
  }
  get cleared() {
    return this.round > 0 && this.result === 'Toutes les pièces !'
  }
  nextHouse() {
    if (!this.cleared) throw Error('Maison incomplète')
    const previous = this.residents
    const next = new Game(
      3,
      this.random(4294967296),
      this.round + 1,
      this.points,
      this.rules,
      previous,
    )
    next.sound = this.sound
    next.night = this.night
    next.theme = (this.theme + 1) % 4
    next.animal = this.animal
    next.costume = this.costume
    next.onReward = this.onReward
    return next
  }
  get alertness() {
    // Advance continuously, including after the challenge reaches three floors.
    const progress = Math.min(
      1,
      this.elapsed / this.duration + (this.score / this.total) * 0.4,
    )
    if (!this.round) return this.difficulty * 0.32 + progress * 0.27
    const stage = this.round - 1 + progress * 0.8
    return stage / (stage + 3)
  }
  get hearing() {
    return 2.5 + this.alertness * 6
  }
  private footsteps(travel: number, dt: number) {
    this.moving = travel > 0.00001
    this.quiet = this.moving && travel / dt < 2.6
    if (!this.moving || this.quiet || this.silence > 0 || this.grace > 0) {
      this.stride = 0
      return
    }
    this.stride += travel
    if (this.stride < 1.15) return
    this.stride -= 1.15
    this.pulse = 0.3
    this.sound('step')
    for (const o of this.owners) this.listen(o)
  }
  private listen(o: Owner) {
    if (o.slip > 0 || this.z !== o.ez || o.hunt > 0 || o.notice > 0) return
    const hearing = this.hearing + (this.speed > 0 ? 1 : 0)
    if (distance(o.enemy, this.p) > hearing) return
    // Sound travels through doorways. A wall lengthens the route.
    const source = at(this.p),
      route = paths(this.floor.tiles, source)
    let n = at(o.enemy)
    for (let i = 0; i < Math.floor(hearing) && n !== source; i++) n = route[n]
    if (n !== source) return
    alert(o, source)
  }
  get floor() {
    return this.floors[this.z]
  }
  get total() {
    return 20 * this.floors.length
  }
  private generate(down = cell(1, 13)): Floor {
    const tiles = Array(W * H).fill(0),
      rooms = tiles.slice(),
      items = new Map<number, string>()
    const xs = [0, 7 + this.random(4), 16 + this.random(4), 26],
      ys = [0, 5 + this.random(2), 10, 14]
    const up = cell(down % W < 13 ? 25 : 1, this.random(2) ? 1 : 13)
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
    if (this.random(2)) for (const row of plan) row.reverse()
    if (this.random(2)) {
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
          const first = n + stride * this.random(len - 1)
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
      wall.sort(
        (a, b) => Math.abs((a % W) - center) - Math.abs((b % W) - center),
      )
      const place = (id: number, spots: number[]) => {
        const wide = (id >= 5 && id <= 10) || id === 14
        for (const n of spots) {
          const footprint = wide ? [n, n + 1] : [n]
          if (
            footprint.some(
              (k) => rooms[k] !== kind || tiles[k] || blocked.has(k),
            )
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
        n < 0
          ? wall
          : wall.filter((k) => Math.floor(k / W) !== Math.floor(n / W))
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
      { length: 6 - this.difficulty * 2 },
      (_, i) => icons[i % 4],
    )
    if (this.difficulty === 2) {
      const first = this.random(4)
      bonuses.splice(
        0,
        2,
        icons[first],
        icons[(first + 1 + this.random(3)) % 4],
      )
    }
    for (const item of [...Array(20).fill('coin'), ...bonuses, '🪶'])
      items.set(free.splice(this.random(free.length), 1)[0], item)
    // Floor objects occupy distinct walkable squares away from stairs.
    const options = free.filter((n) =>
      [up, down, start].every((m) => distance(pos(n), pos(m)) > 1.5),
    )
    const take = (accept: (n: number) => boolean = () => true) => {
      const candidates = options.filter(accept)
      const pool = candidates.length ? candidates : options
      const n = pool[this.random(pool.length)]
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
      Array.from({ length: 1 + this.difficulty }, () => take()),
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
        this.secret,
        this.seed + down,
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
  private nearbySpot() {
    const n = at(this.p)
    return (
      neighbors
        .map((d) => n + d)
        .find((k) =>
          [5, 6, 7, 12, 16].includes(Math.abs(this.floor.tiles[k])),
        ) ?? -1
    )
  }
  interaction() {
    if (this.hidden) return 'Sortir'
    if (this.kit.box) return 'Quitter le carton'
    if (this.z < this.difficulty && distance(this.p, pos(this.floor.up)) < 1.15)
      return 'Monter'
    if (this.z > 0 && distance(this.p, pos(this.floor.down)) < 1.15)
      return 'Descendre'
    if (this.floor.vents.some((n) => distance(this.p, pos(n)) < 0.8))
      return 'Conduit'
    if (canFeed(this)) return 'Donner la friandise'
    const n = at(this.p)
    const special = trick(this, n)
    if (special) return special
    if (this.nearbySpot() >= 0) return 'Se cacher'
    const { closed, door, mate } = this.floor.fun
    if (!closed && neighbors.some((d) => n + d === door || n + d === mate))
      return 'Fermer'
    const item = drop(this, n)
    if (item) return item
    if (this.bananas && !this.floor.peels.has(at(this.p))) return '🍌 Poser'
    return ''
  }
  action() {
    if (this.result) return
    const what = this.interaction()
    if (!what) return
    if (perform(this, at(this.p), what)) {
      if (what === 'Trésor') this.notify('+10')
      this.sound('action')
      return
    }
    if (what === 'Donner la friandise') {
      feed(this)
      this.notify('Merci !')
    } else if (what === 'Conduit') {
      const [a, b] = this.floor.vents
      this.p = pos(distance(this.p, pos(a)) < 0.8 ? b : a)
      this.grace = 0.9
      this.pulse = 0
      this.stride = 0
      this.notify('Passage secret !')
      this.onReward('vent', 0)
    } else if (what === '🍌 Poser') {
      this.floor.peels.add(at(this.p))
      this.bananas--
      this.notify('Piège posé !')
    } else if (what === 'Se cacher' || what === 'Sortir') {
      if (
        !this.hidden &&
        this.owners.some((o) => o.hunt > 0 && this.visible(o))
      ) {
        this.notify('Il te voit !')
        return
      }
      if (this.hidden) leaving(this)
      this.hidingSpot = this.hidden ? -1 : this.nearbySpot()
      this.hidden = !this.hidden
      if (this.hidden) {
        this.feats.hides++
        this.onReward('hide', 0)
      }
      if (!this.hidden) this.grace = 0.6
    } else {
      const up = what === 'Monter'
      for (const o of this.owners) {
        if (o.ez !== this.z) continue
        if (o.kind === 'detective' && this.visible(o)) {
          o.goalZ = this.z + (up ? 1 : -1)
          o.target = up ? this.floor.up : this.floor.down
          o.special.trail = this.neighborhood.serial
          o.special.phase = 'idle'
        }
        o.heard = 0
      }
      this.pulse = 0
      this.stride = 0
      this.z += up ? 1 : -1
      this.p = pos(up ? this.floor.down : this.floor.up)
      this.grace = 1.2
      this.notify(this.z ? 'Étage ' + this.z : 'RDC')
    }
    this.sound('action')
  }
  ray(o: Owner, a: number, limit = this.sight) {
    return this.rayDistance(o, Math.cos(a), Math.sin(a), limit)
  }
  // Step between tile boundaries, using the same occlusion for sight and display.
  rayDistance(o: Owner, dx: number, dy: number, limit = this.sight) {
    const tiles = this.floors[o.ez].tiles,
      { x, y } = o.enemy
    const ix = Math.floor(x),
      iy = Math.floor(y)
    const stepX = dx < 0 ? -1 : 1,
      stepY = dy < 0 ? -W : W
    const tx = dx === 0 ? Infinity : Math.abs(1 / dx),
      ty = dy === 0 ? Infinity : Math.abs(1 / dy)
    let nx = (dx < 0 ? x - ix : ix + 1 - x) * tx,
      ny = (dy < 0 ? y - iy : iy + 1 - y) * ty
    let index = iy * W + ix
    while (Math.min(nx, ny) < limit) {
      if (nx < ny) {
        index += stepX
        if (tiles[index]) return nx
        nx += tx
      } else {
        index += stepY
        if (tiles[index]) return ny
        ny += ty
      }
    }
    return limit
  }
  private visible(o: Owner) {
    if (
      asleep(o) ||
      o.ez !== this.z ||
      this.ghost > 0 ||
      this.grace > 0 ||
      this.hidden
    )
      return false
    const a = Math.atan2(this.p.y - o.enemy.y, this.p.x - o.enemy.x),
      dist = distance(this.p, o.enemy)
    return (
      dist < this.sight &&
      (!this.kit.box || dist < 1.5) &&
      (o.hunt > 0 || Math.cos(o.angle - a) > Math.cos(this.beam)) &&
      this.ray(o, a, dist) >= dist
    )
  }
  private notify(message: string) {
    this.flash = 0.8
    this.message = message
  }
  private collect() {
    const f = this.floor
    const n = at(this.p)
    if (this.z === 0 && this.neighborhood.treat === n) {
      this.kit.treat = true
      this.neighborhood.treat = -1
      this.notify('Friandise !')
      this.sound('bonus')
    }
    if (f.key === n) {
      f.key = -1
      this.notify('Clé trouvée !')
      this.sound('bonus')
    }
    if (f.chest === n && !f.unlocked) {
      if (f.key === -1) {
        f.unlocked = true
        this.bonusCoins += 5
        this.notify('+5 boutique !')
        this.sound('win')
        this.onReward('chest', 5)
      } else this.notify('Cherche la clé !')
    }
    if (f.banana === n) {
      f.banana = -1
      this.bananas++
      this.notify('Banane !')
      this.sound('bonus')
    }
    if (f.webs.delete(n)) {
      this.slow = 2
      this.notify('Ça colle !')
    }
    for (const [n, item] of this.floor.items) {
      if (
        distance(this.p, pos(n)) >
        (this.magnet > 0 && item === 'coin' ? 2.4 : 0.68)
      )
        continue
      this.floor.items.delete(n)
      if (item === 'coin') {
        this.score++
        collecting(this)
        this.onReward('coin', 1)
        if (this.night && this.score === 10) this.onReward('night', 0)
        this.notify('+1')
      }
      if (item === '⚡') {
        this.speed = 5
        this.notify('Vitesse !')
      }
      if (item === '🕶️') {
        this.ghost = 5
        this.notify('Camouflage !')
      }
      if (item === '🧲') {
        this.magnet = 10
        this.notify('Aimant !')
      }
      if (item === '🪶') {
        this.silence = 10
        this.pulse = 0
        this.stride = 0
        this.notify('Sans bruit !')
      }
      if (item === '⏰') {
        this.time += 15
        this.notify('+15 s')
      }
      this.sound(item === 'coin' ? 'coin' : 'bonus')
    }
  }
  predict(dx: number, dy: number, dt: number) {
    if (!this.hidden && !this.result) this.move(dx, dy, dt, true)
  }
  private move(dx: number, dy: number, dt: number, preview = false) {
    const p = this.p,
      step =
        (dt *
          (this.kit.box
            ? 1.5
            : this.slow > 0
              ? 1.8
              : this.speed > 0
                ? 6.7
                : 4.3)) /
        Math.max(1, Math.hypot(dx, dy))
    const clear = (x: number, y: number) =>
      [-0.24, 0.24].every((i) =>
        [-0.24, 0.24].every((j) => !this.floor.tiles[cell(x + i, y + j)]),
      )
    const before = { ...p }
    if (dx) this.facing = Math.sign(dx)
    if (clear(p.x + dx * step, p.y)) p.x += dx * step
    if (clear(p.x, p.y + dy * step)) p.y += dy * step
    if (!preview) {
      this.footsteps(distance(before, p), dt)
      leaveTraces(this, before)
    }
  }
  private patrol(o: Owner, dt: number, players: Game[]) {
    o.slip -= dt
    if (o.slip > 0 || rest(this, o, dt)) return
    const fun = this.floors[o.ez].fun
    if (
      this.floors[o.ez].peels.delete(at(o.enemy)) ||
      soaped(this, o, at(o.enemy))
    ) {
      this.feats.traps++
      o.slip = 2.5
      o.notice = 0
      o.hunt = 0
      o.heard = 0
      intervention(this, o, dt, false, players)
      this.onReward('slip', 0)
      if (this.z === o.ez) {
        this.notify('Glissade !')
        this.sound('bonus')
      }
      return
    }
    const seen = this.visible(o)
    if (!seen) o.notice = 0
    if (intervention(this, o, dt, seen, players)) return
    if (!seen && o.hunt <= 0 && fun.decoy >= 0 && o.kind !== 'handyman') {
      const toy = pos(fun.decoy)
      const angle = Math.atan2(toy.y - o.enemy.y, toy.x - o.enemy.x)
      const dist = distance(o.enemy, toy)
      if (
        Math.cos(o.angle - angle) > Math.cos(this.beam) &&
        this.ray(o, angle) >= dist
      ) {
        o.target = fun.decoy
        o.goalZ = o.ez
        o.heard = 2
        fun.decoy = -1
      }
    }
    o.notice = seen ? o.notice + dt : 0
    if (seen && (o.hunt > 0 || o.notice >= 0.7 - this.alertness * 0.52)) {
      if (o.hunt <= 0) this.sound('alert')
      o.heard = 0
      o.hunt = 3
      o.goalZ = this.z
      o.target = at(this.p)
    }
    const factor = pace(this, o, dt)
    track(this, o, seen)
    if (o.notice > 0 && o.hunt <= 0) return
    const map = this.floors[o.ez]
    if (
      o.kind !== 'detective' &&
      o.heard <= 0 &&
      o.goalZ !== this.z &&
      (o.hunt <= 0 || at(o.enemy) === o.target)
    ) {
      o.goalZ = this.z
      o.target = cell(13, 12)
    }
    const dest =
      o.goalZ === o.ez ? o.target : o.goalZ > o.ez ? map.up : map.down
    if (o.destination !== dest) {
      o.route = paths(map.tiles, dest)
      o.destination = dest
    }
    const here = at(o.enemy)
    if (o.waypoint < 0) o.waypoint = o.route![here]
    if (
      fun.closed &&
      [fun.door, fun.mate].some((n) => n === here || n === o.waypoint)
    )
      return
    const q = pos(o.waypoint),
      len = distance(o.enemy, q)
    if (len < 0.025) {
      o.enemy = q
      o.waypoint = -1
      if (here !== dest) return
      if (o.goalZ !== o.ez) {
        const up = o.goalZ > o.ez
        o.ez += up ? 1 : -1
        o.enemy = pos(up ? this.floors[o.ez].down : this.floors[o.ez].up)
        o.destination = -1
      } else if (!seen) {
        // A detective without clues tours all floors, regardless of player location.
        if (o.kind === 'detective' && this.floors.length > 1) {
          o.goalZ = (o.ez + 1) % this.floors.length
          o.target = cell(13, 12)
        } else {
          do {
            o.target = this.random(W * H)
          } while (map.tiles[o.target])
        }
        o.hunt = 0
      }
      return
    }
    o.angle = Math.atan2(q.y - o.enemy.y, q.x - o.enemy.x)
    const patrol = 1.55 + this.alertness * 1.53
    let speed = patrol
    if (o.hunt > 0) {
      const percent = this.round
        ? this.rules.chasePercent
        : modeFor(this.rules, this.difficulty).chasePercent
      speed = ((patrol + 1.12) * percent) / 100
    }
    const move = Math.min(len, dt * speed * factor)
    o.enemy.x += Math.cos(o.angle) * move
    o.enemy.y += Math.sin(o.angle) * move
  }
  advancePlayer(dt: number, dx: number, dy: number) {
    this.elapsed += dt
    this.slow -= dt
    this.ghost -= dt
    this.speed -= dt
    this.magnet -= dt
    this.silence -= dt
    this.flash -= dt
    this.grace -= dt
    this.pulse -= dt
    if (this.hidden) {
      this.moving = false
      this.stride = 0
    }
    if (!this.hidden) {
      this.move(dx, dy, dt)
      this.collect()
    }
  }
  advancePatrols(dt: number, other?: Game) {
    advanceProps(this, dt)
    const players = other ? [this, other] : [this]
    advanceNeighborhood(this, players, dt)
    const fleeing = this.owners.some((o) => o.hunt > 0)
    for (const o of this.owners) {
      o.hunt -= dt
      o.heard -= dt
      const followOther =
        other &&
        ((other.visible(o) &&
          (!this.visible(o) ||
            distance(other.p, o.enemy) < distance(this.p, o.enemy))) ||
          (!this.visible(o) && other.z === o.ez && this.z !== o.ez))
      const target = followOther ? other : this
      target.patrol(o, dt, players)
    }
    for (const o of this.owners) {
      if (!o.special.escaped || o.hunt > 0 || o.special.phase === 'track')
        continue
      o.special.escaped = false
      if (!this.caught && !other?.caught)
        award(this, o.kind === 'detective' ? 'noTracks' : 'outRun')
    }
    if (
      fleeing &&
      !this.owners.some((o) => o.hunt > 0) &&
      !this.caught &&
      !other?.caught
    )
      this.feats.escapes++
  }
  get caught() {
    return (
      !this.hidden &&
      this.ghost <= 0 &&
      this.grace <= 0 &&
      this.owners.some(
        (o) =>
          !asleep(o) &&
          o.slip <= 0 &&
          o.ez === this.z &&
          distance(this.p, o.enemy) < 0.68,
      )
    )
  }
  tick(dt: number, dx = 0, dy = 0) {
    if (this.result) return
    this.time = Math.max(0, this.time - dt)
    if (!this.time) {
      this.result = 'Temps écoulé !'
      return
    }
    this.advancePlayer(dt, dx, dy)
    this.advancePatrols(dt)
    if (this.caught) this.result = 'Attrapé !'
    else if (this.score === this.total) {
      this.result = 'Toutes les pièces !'
      this.onReward('clear', 0)
      if (this.round >= 3) this.onReward('challenge', 0)
    }
  }
}
