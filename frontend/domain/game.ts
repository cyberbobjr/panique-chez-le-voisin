import { Action, type Interaction } from './actions.ts'
import {
  advanceProps,
  drop,
  newFeats,
  perform,
  soaped,
  trick,
} from './mischief.ts'
import { defaults, modeFor, stageFor } from './rules.ts'
import { rotateTheme, settings } from './settings.ts'
import { install, type Mechanism } from './placement.ts'
import {
  advanceMechanisms,
  advanceMotion,
  blocked,
  contact,
  modifyMotion,
  newMotion,
  mechanicAction,
  mechanicInteraction,
  moveJump,
  opaque,
  resetCrossing,
  sheltered,
} from './mechanics.ts'
import { advanceEvents, endEvents, newCalendar } from './events.ts'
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
  dogCells,
  feed,
  intervention,
  leaveTraces,
  leaving,
  newNeighborhood,
  pace,
  rest,
  track,
  wakeDog,
} from './behavior.ts'
import { cell, pos, W, H, distance, start, paths, at, neighbors } from './grid.ts'
import { generateFloor, type Floor } from './floor.ts'
import { Owner } from './owner.ts'
import { balanceSupplies, Power } from './supplies.ts'

export { cell, pos, W, H, distance, start, paths } from './grid.ts'
export type { Floor } from './floor.ts'
export { powerIds as icons } from './supplies.ts'
export class Game {
  started = false
  wonRecorded = false
  feats = newFeats()
  neighborhood = newNeighborhood()
  readonly #dogSites: ReturnType<typeof dogCells>
  get dogSites() {
    return this.#dogSites
  }
  kit = { box: false, toy: false, soap: false, treat: false }
  get secret() {
    return this.round > 0 && this.round % 5 === 0
  }
  night = false
  theme = 0
  mode: number
  generator: number
  mechanisms: Mechanism[][]
  motion = newMotion()
  calendar: ReturnType<typeof newCalendar>
  #peer?: Game
  get peer() {
    return this.#peer
  }
  setPeer(other: Game) {
    this.#peer = other
  }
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
      : modeFor(this.rules, this.mode).seconds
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
    theme = 0,
    generator = 3,
  ) {
    this.mode = difficulty
    this.generator = generator
    this.theme = theme
    this.round = difficulty === 3 ? round : 0
    this.bank = bank
    this.rules = rules
    this.difficulty = this.round
      ? Math.min(2, Math.floor((round - 1) / 2))
      : difficulty === 4
        ? 1
        : difficulty
    this.time = this.duration
    this.seed = this.randomState = seed
    for (let i = 0; i <= this.difficulty; i++) {
      const floor = generateFloor(
        (limit) => this.random(limit),
        this.difficulty,
        this.secret,
        this.seed,
        this.floors[i - 1]?.up,
      )
      this.floors.push(floor)
    }
    this.placeOwners(
      this.round
        ? stageFor(rules, this.round).owners
        : modeFor(rules, this.mode).owners,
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
    this.#dogSites = dogCells(this)
    if (kinds.includes('dog')) addDog(this, generator >= 2 && theme === 0)
    this.mechanisms = this.floors.map((_, z) => install(this, z))
    if (generator >= 3)
      this.floors.forEach((f, z) => balanceSupplies(f, theme, this.difficulty, z))
    this.calendar = newCalendar(this)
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
      rotateTheme(this.rules, this.theme, this.seed, this.round + 1),
    )
    next.sound = this.sound
    next.night = this.night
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
    wakeDog(this, this.z, at(this.p), settings(this).range)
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
  interaction(): Interaction {
    if (this.motion.jump > 0) return ''
    if (this.hidden) return Action.leaveHiding
    if (this.kit.box) return Action.leaveBox
    if (this.z < this.difficulty && distance(this.p, pos(this.floor.up)) < 1.15)
      return Action.goUp
    if (this.z > 0 && distance(this.p, pos(this.floor.down)) < 1.15)
      return Action.goDown
    if (this.floor.vents.some((n) => distance(this.p, pos(n)) < 0.8))
      return Action.useVent
    if (canFeed(this)) return Action.feedDog
    const n = at(this.p)
    const special = trick(this, n)
    if (special) return special
    const mechanic = mechanicInteraction(this, n)
    if (mechanic) return mechanic
    if (this.nearbySpot() >= 0) return Action.hide
    const { closed, door, mate } = this.floor.fun
    if (!closed && neighbors.some((d) => n + d === door || n + d === mate))
      return Action.closeDoor
    const item = drop(this, n)
    if (item) return item
    if (this.bananas && !this.floor.peels.has(at(this.p))) return Action.dropPeel
    return ''
  }
  action() {
    if (this.result) return
    const what = this.interaction()
    if (!what) return
    if (mechanicAction(this, what)) return
    if (perform(this, at(this.p), what)) {
      if (what === Action.takeTreasure) this.notify('+10')
      this.sound('action')
      return
    }
    if (what === Action.feedDog) {
      feed(this)
      this.notify('Merci !')
    } else if (what === Action.useVent) {
      resetCrossing(this)
      const [a, b] = this.floor.vents
      this.p = pos(distance(this.p, pos(a)) < 0.8 ? b : a)
      this.grace = 0.9
      this.pulse = 0
      this.stride = 0
      this.notify('Passage secret !')
      this.onReward('vent', 0)
    } else if (what === Action.dropPeel) {
      this.floor.peels.add(at(this.p))
      this.bananas--
      this.notify('Piège posé !')
    } else if (what === Action.hide || what === Action.leaveHiding) {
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
    } else if (what === Action.goUp || what === Action.goDown) {
      const up = what === Action.goUp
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
      resetCrossing(this)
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
  rayDistance(
    o: Pick<Owner, 'ez' | 'enemy'>,
    dx: number,
    dy: number,
    limit = this.sight,
  ) {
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
        if (tiles[index] || opaque(this, o.ez, index)) return nx
        nx += tx
      } else {
        index += stepY
        if (tiles[index] || opaque(this, o.ez, index)) return ny
        ny += ty
      }
    }
    return limit
  }
  private visible(o: Owner) {
    if (
      asleep(o) ||
      o.ez !== this.z ||
      sheltered(this) ||
      this.motion.jump > 0 ||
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
      if (item === Power.speed) {
        this.speed = 5
        this.notify('Vitesse !')
      }
      if (item === Power.disguise) {
        this.ghost = 5
        this.notify('Camouflage !')
      }
      if (item === Power.magnet) {
        this.magnet = 10
        this.notify('Aimant !')
      }
      if (item === Power.feather) {
        this.silence = 10
        this.pulse = 0
        this.stride = 0
        this.notify('Sans bruit !')
      }
      if (item === Power.clock) {
        this.time += 15
        this.notify('+15 s')
      }
      this.sound(item === 'coin' ? 'coin' : 'bonus')
    }
  }
  predict(dx: number, dy: number, dt: number) {
    if (!this.hidden && !this.result && !this.motion.jump)
      this.move(dx, dy, dt, true)
  }
  displace(dx: number, dy: number) {
    const p = this.p
    const clear = (x: number, y: number) => {
      for (let i = -0.24; i <= 0.24; i += 0.48)
        for (let j = -0.24; j <= 0.24; j += 0.48) {
          const n = cell(x + i, y + j)
          if (this.floor.tiles[n] !== 0 || blocked(this, this.z, n, this))
            return false
        }
      return true
    }
    // Keep fast belts, frame stalls and water impulses inside the same collision envelope.
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) return
    dx = Math.max(-W, Math.min(W, dx))
    dy = Math.max(-H, Math.min(H, dy))
    const count = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 0.22)
    for (let i = 0; i < count; i++) {
      if (dx && clear(p.x + dx / count, p.y)) p.x += dx / count
      if (dy && clear(p.x, p.y + dy / count)) p.y += dy / count
    }
  }
  private move(dx: number, dy: number, dt: number, preview = false) {
    const motion = modifyMotion(this, dx, dy, dt, preview)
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
    const before = { ...p }
    if (dx) this.facing = Math.sign(dx)
    this.displace(motion.x * step, motion.y * step)
    if (!preview) {
      this.footsteps(distance(before, p), dt)
      leaveTraces(this, before)
      contact(this, before)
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
    // Automatic gates are not player tricks. The handyman waits like other owners.
    if (blocked(this, o.ez, o.waypoint)) return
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
        : modeFor(this.rules, this.mode).chasePercent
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
    advanceMotion(this, dt)
    if (this.motion.jump > 0) {
      moveJump(this, dt)
      return
    }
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
      if (!this.caught && !other?.caught) {
        award(this, o.kind === 'detective' ? 'noTracks' : 'outRun')
        if (
          o.kind === 'detective' &&
          (this.motion.floured || other?.motion.floured)
        )
          award(this, 'flour')
      }
      if (o.kind === 'detective') {
        this.motion.floured = false
        if (other) other.motion.floured = false
      }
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
      !this.motion.jump &&
      !sheltered(this) &&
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
      endEvents([this])
      return
    }
    const players = [this]
    advanceMechanisms(players, dt)
    this.advancePlayer(dt, dx, dy)
    advanceEvents(players, dt)
    this.advancePatrols(dt)
    if (this.caught) this.result = 'Attrapé !'
    else if (this.score === this.total) {
      this.result = 'Toutes les pièces !'
      this.onReward('clear', 0)
      if (this.round >= 3) this.onReward('challenge', 0)
    }
    if (this.result) endEvents([this])
  }
}
