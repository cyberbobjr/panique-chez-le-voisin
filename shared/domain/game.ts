// One player's house: state, timers and scoring. The rules live in the
// modules it delegates to (house-factory, player-movement, sight, patrol,
// contextual-actions). Public members are read by saves, frames and renderers.
import { GameResult, type Result, type Message } from './feedback.ts'
import { grant } from './achievements.ts'
import { layout, originalLayout } from './layout.ts'
import { house } from './houses.ts'
import type { Interaction } from './actions.ts'
import { advanceProps } from './mischief.ts'
import { defaults, modeFor, stageFor } from './rules.ts'
import { rotateTheme } from './settings.ts'
import { install } from './placement.ts'
import type { Mechanism } from './mechanism.ts'
import { nextState, scale } from './random.ts'
import { newMotion } from './walker.ts'
import { endEvents, newCalendar } from './events.ts'
import type { Calendar } from './calendar.ts'
import type { Scene } from './house-state.ts'
import type { GameOptions } from './game-options.ts'
import { tickHouse, type Input, type TickStrategy } from './tick.ts'
import { GameMode } from './modes.ts'
import { cast, tracker, type Kind } from './neighbors.ts'
import { addDog, advanceNeighborhood, dogCells } from './behavior.ts'
import { House } from './house.ts'
import type { Neighborhood } from './neighborhood.ts'
import type { Feats } from './feats.ts'
import { pos, start } from './grid.ts'
import {
  generateFloors,
  placePatrols,
  castResidents,
  stockFloors,
} from './house-factory.ts'
import type { Floor } from './floor.ts'
import { Owner } from './owner.ts'
import { receivePickup } from './pickups.ts'
import {
  caughtBy,
  patrolOwner,
  patrolTarget,
  settleEscapes,
} from './patrol.ts'
import { interactionAt, performAction } from './contextual-actions.ts'
import { castDistance, castRay } from './sight.ts'
import {
  advanceClocks,
  advancePlayer,
  displacePlayer,
  respawn,
  walk,
} from './player-movement.ts'
import { coinsPerFloor, type Sources, type Pickup } from './supplies.ts'

export { cell, pos, W, H, distance, start, paths } from './grid.ts'
export type { Floor } from './floor.ts'
export { powerIds as icons } from './supplies.ts'

export class Game {
  started = false
  wonRecorded = false
  readonly #house: House
  // Score and clock. Cooperating partners share one tally.
  #tally: Tally = { score: 0, time: 0 }
  bank: number
  kit = { box: false, toy: false, soap: false, treat: false }
  night = false
  motion = newMotion()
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
  z = 0
  p = pos(start)
  declare powerSources?: Sources
  speed = 0
  ghost = 0
  magnet = 0
  silence = 0
  flash = 0
  message: Message = ''
  hidden = false
  facing = 1
  moving = false
  quiet = false
  pulse = 0
  /** Footstep distance so far. Saved; written by player-movement. */
  stride = 0
  elapsed = 0
  result: Result = ''
  grace = 0
  sound = (_name: string) => {}
  #randomState: number
  /** Seeded generator state, read-only. Saved. */
  get randomState() {
    return this.#randomState
  }
  // Draws from this player's seeded stream; owners it works for use it too.
  random(n: number) {
    this.#randomState = nextState(this.#randomState)
    return scale(this.#randomState, n)
  }
  // A second player of `lead`'s house: it shares the house and starts its own
  // random stream where the house's generation left it. With `sharedClock`, the
  // two players count one score and one clock (cooperation).
  static partnerOf(lead: Game, sharedClock: boolean) {
    const guest = new Game(
      { difficulty: lead.mode, bank: lead.bank, rules: lead.rules },
      lead.#house,
    )
    if (sharedClock) guest.#tally = lead.#tally
    return guest
  }
  // With a house, only the player's own options apply: the house is not rebuilt.
  constructor(
    {
      difficulty,
      seed = Math.floor(Math.random() * 4294967296),
      round = 1,
      bank = 0,
      rules = defaults,
      previous = [],
      theme = 0,
      generator = 3,
      limits = generator >= 3 ? layout : originalLayout,
    }: GameOptions,
    house?: House,
  ) {
    this.#house = house ?? new House({ difficulty, seed, round, rules, theme, generator, limits })
    this.bank = bank
    this.time = this.duration
    if (house) this.#randomState = house.start
    else {
      this.#randomState = seed
      this.#generate(previous)
    }
  }
  #generate(previous: Kind[]) {
    this.floors = generateFloors((limit) => this.random(limit), this.difficulty, {
      secret: this.secret,
      seed: this.seed,
      baseCount: this.items.floor.baseCount,
    })
    this.#house.start = this.#randomState
    this.owners = placePatrols(
      this.round
        ? stageFor(this.rules, this.round).owners
        : modeFor(this.rules, this.mode).owners,
      this.floor.tiles,
      this.p,
    )
    const kinds = cast(
      this.rules,
      this.difficulty,
      this.round,
      this.seed,
      this.owners.length,
      previous,
    )
    castResidents(this.owners, kinds)
    this.#house.dogSites = dogCells(this)
    if (kinds.includes(tracker.id))
      addDog(this, this.generator >= 2 && house(this.theme).sleepDog)
    this.mechanisms = this.floors.map((_, z) => install(this, z))
    if (this.generator >= 3)
      stockFloors(
        this.floors,
        this.theme,
        this.difficulty,
        this.layout.powers,
        this.items.floor.gap,
        this.seed,
      )
    this.calendar = newCalendar(this)
  }
  // Shared with the other player of the house.
  get owners() {
    return this.#house.owners
  }
  set owners(value: Owner[]) {
    this.#house.owners = value
  }
  get floors() {
    return this.#house.floors
  }
  set floors(value: Floor[]) {
    this.#house.floors = value
  }
  get mechanisms() {
    return this.#house.mechanisms
  }
  set mechanisms(value: Mechanism[][]) {
    this.#house.mechanisms = value
  }
  get calendar() {
    return this.#house.calendar
  }
  set calendar(value: Calendar) {
    this.#house.calendar = value
  }
  get neighborhood() {
    return this.#house.neighborhood
  }
  set neighborhood(value: Neighborhood) {
    this.#house.neighborhood = value
  }
  get feats() {
    return this.#house.feats
  }
  set feats(value: Feats) {
    this.#house.feats = value
  }
  get theme() {
    return this.#house.theme
  }
  set theme(value: number) {
    this.#house.theme = value
  }
  get generator() {
    return this.#house.generator
  }
  get dogSites() {
    return this.#house.dogSites
  }
  get layout() {
    return this.#house.layout
  }
  get items() {
    return this.#house.items
  }
  get mode() {
    return this.#house.mode
  }
  get round() {
    return this.#house.round
  }
  get difficulty() {
    return this.#house.difficulty
  }
  get seed() {
    return this.#house.seed
  }
  get rules() {
    return this.#house.rules
  }
  get secret() {
    return this.#house.secret
  }
  get duration() {
    return this.round
      ? stageFor(this.rules, this.round).seconds
      : modeFor(this.rules, this.mode).seconds
  }
  get score() {
    return this.#tally.score
  }
  set score(value: number) {
    this.#tally.score = value
  }
  get time() {
    return this.#tally.time
  }
  set time(value: number) {
    this.#tally.time = value
  }
  get residents() {
    const cast = new Set(this.owners.map((o) => o.kind))
    if (this.neighborhood.dog) cast.add(tracker.id)
    return [...cast]
  }
  get beatPair() {
    return (
      this.result === GameResult.victory &&
      new Set(this.owners.map((o) => o.kind)).size >= 2
    )
  }
  get points() {
    return this.bank + this.score
  }
  get cleared() {
    return this.round > 0 && this.result === GameResult.victory
  }
  nextHouse() {
    if (!this.cleared) throw Error('House incomplete')
    const previous = this.residents
    const next = new Game({
      difficulty: GameMode.Challenge,
      seed: this.random(4294967296),
      round: this.round + 1,
      bank: this.points,
      rules: this.rules,
      previous,
      theme: rotateTheme(this.rules, this.theme, this.seed, this.round + 1),
    })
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
  get floor() {
    return this.floors[this.z]
  }
  get total() {
    return coinsPerFloor * this.floors.length
  }
  interaction(): Interaction {
    return interactionAt(this)
  }
  action() {
    performAction(this)
  }
  ray(o: Owner, a: number, limit = this.sight) {
    return castRay(this, o, a, limit)
  }
  rayDistance(
    o: Pick<Owner, 'ez' | 'enemy'>,
    dx: number,
    dy: number,
    limit = this.sight,
  ) {
    return castDistance(this, o, dx, dy, limit)
  }
  notify(message: Message) {
    this.flash = 0.8
    this.message = message
  }
  receive(item: Pickup) {
    receivePickup(this, item, () => {
      this.stride = 0
    })
  }
  predict(dx: number, dy: number, dt: number) {
    if (!this.hidden && !this.result && !this.motion.jump)
      walk(this, dx, dy, dt, true)
  }
  displace(dx: number, dy: number) {
    displacePlayer(this, dx, dy)
  }
  respawnAt(n: number) {
    respawn(this, n)
  }
  advanceTimers(dt: number) {
    advanceClocks(this, dt)
  }
  advancePlayer(dt: number, dx: number, dy: number, deferCollection = false) {
    return advancePlayer(this, dt, dx, dy, deferCollection)
  }
  advancePatrols(dt: number, other?: Scene) {
    advanceProps(this, dt)
    const players = other ? [this, other] : [this]
    advanceNeighborhood(this, players, dt)
    const fleeing = this.owners.some((o) => o.hunt > 0)
    for (const o of this.owners) {
      o.hunt -= dt
      o.heard -= dt
      const target = patrolTarget(this, other, o)
      patrolOwner(target, o, dt, players, (n) => target.random(n))
    }
    settleEscapes(this, other, fleeing)
  }
  get caught(): boolean {
    return caughtBy(this)
  }
  tick(dt: number, dx = 0, dy = 0) {
    tickHouse(new Solo(this), dt, [{ x: dx, y: dy, action: false }])
  }
}

type Tally = { score: number; time: number }

// The solo player's style: its own clock, moves and outcome.
class Solo implements TickStrategy {
  readonly players: Game[]
  private readonly game: Game

  constructor(game: Game) {
    this.game = game
    this.players = [game]
  }

  begin() {
    return !this.game.result
  }

  clock(dt: number) {
    const g = this.game
    g.time = Math.max(0, g.time - dt)
    if (g.time) return true
    g.result = GameResult.timeout
    endEvents([g])
    return false
  }

  move(dt: number, inputs: Input[]) {
    this.game.advancePlayer(dt, inputs[0].x, inputs[0].y)
  }

  settledEarly() {
    return false
  }

  patroller() {
    return 0
  }

  settle() {
    const g = this.game
    if (g.caught) g.result = GameResult.caught
    else if (g.score === g.total) {
      g.result = GameResult.victory
      grant(g, 'clear')
      if (g.round) grant(g, 'challenge', 0, g.round)
    }
  }

  finished() {
    return !!this.game.result
  }
}
