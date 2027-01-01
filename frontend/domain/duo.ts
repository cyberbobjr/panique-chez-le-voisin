import { GameResult } from './feedback.ts'
import { animals, costumes } from './profile.ts'
import { Game, distance, cell, paths } from './game.ts'
import type { Rules } from './rules.ts'
import { advanceEvents, endEvents } from './events.ts'
import { advanceMechanisms, sheltered } from './mechanics.ts'
import { Duel, duelLead } from './duel.ts'

export type PlayStyle = 'coop' | 'duel'
export type Input = { x: number; y: number; action: boolean }
export const still = (): Input => ({ x: 0, y: 0, action: false })
export type Partner = {
  respawn?: number
  jump?: number
  sticky?: number
  sheltered?: boolean
  p: Game['p']
  z: number
  animal: number
  costume: number
  boxed: boolean
  hidden: boolean
  captured: boolean
}
export function canRescue(g: Game, other: Partner) {
  if (
    other.respawn !== undefined ||
    !other.captured ||
    g.hidden ||
    g.z !== other.z ||
    distance(g.p, other.p) > 1.3
  )
    return false
  const here = cell(g.p.x, g.p.y),
    there = cell(other.p.x, other.p.y)
  const route = paths(g.floor.tiles, there)
  return here === there || route[here] === there || route[route[here]] === there
}
export class Duo {
  private sounds: string[][] = [[], []]
  readonly style: PlayStyle
  readonly duel?: Duel
  players: Game[]
  captured = [false, false]
  mode: number
  constructor(
    mode: number,
    rules: Rules,
    lead = new Game(mode, undefined, 1, 0, rules),
    style: PlayStyle = 'coop',
  ) {
    this.mode = mode
    this.style = style
    if (style === 'duel') lead = duelLead(mode, rules, lead)
    const guest = new Game(
      mode,
      lead.seed,
      lead.round,
      lead.bank,
      lead.rules,
      [],
      lead.theme,
    )
    guest.floors = lead.floors
    guest.feats = lead.feats
    guest.owners = lead.owners
    guest.neighborhood = lead.neighborhood
    guest.calendar = lead.calendar
    guest.mechanisms = lead.mechanisms
    guest.night = lead.night
    lead.setPeer(guest)
    guest.setPeer(lead)
    for (const g of [lead, guest])
      g.sound = (name) => {
        if (['step', 'coin', 'action', 'slip'].includes(name)) return
        for (const queue of this.sounds)
          if (queue.length < 6 && !queue.includes(name)) queue.push(name)
      }
    guest.costume = 3
    this.players = [lead, guest]
    if (style === 'duel') this.duel = new Duel(this.players, this.captured)
    else guest.p.y -= 1
  }
  dress(i: number, animal: number, costume: number) {
    if (
      !Number.isInteger(animal) ||
      !animals[animal] ||
      !Number.isInteger(costume) ||
      !costumes[costume]
    )
      return
    this.players[i].animal = animal
    this.players[i].costume = costume
  }
  partner(i: number): Partner {
    const { p, z, animal, costume, hidden } = this.players[i]
    return {
      p,
      z,
      animal,
      costume,
      hidden,
      boxed: this.players[i].kit.box,
      captured: this.captured[i],
      respawn: this.duel?.respawn[i],
      jump: this.players[i].motion.jump,
      sticky: this.players[i].motion.sticky,
      sheltered: sheltered(this.players[i]),
    }
  }
  next() {
    const next = new Duo(3, this.players[0].rules, this.players[0].nextHouse())
    next.dress(1, this.players[1].animal, this.players[1].costume)
    return next
  }
  forfeit(loser: number) {
    this.duel?.forfeit(loser)
  }
  tick(dt: number, inputs: Input[]) {
    if (this.duel) return this.duel.tick(dt, inputs)
    const [a, b] = this.players
    if (a.result) return
    a.time = Math.max(0, a.time - dt)
    if (!a.time) {
      a.result = b.result = GameResult.timeout
      endEvents(this.players)
      return
    }
    advanceMechanisms(this.players, dt)
    for (const [i, g] of this.players.entries()) {
      const input = inputs[i],
        other = this.players[1 - i]
      if (this.captured[i]) {
        g.elapsed += dt
        continue
      }
      g.score = a.score
      g.time = a.time
      if (input.action) {
        if (canRescue(g, this.partner(1 - i))) {
          this.captured[1 - i] = false
          g.grace = other.grace = 2
        } else g.action()
      }
      g.advancePlayer(dt, input.x, input.y)
      a.time = g.time
      a.score = g.score
    }
    b.score = a.score
    b.time = a.time
    advanceEvents(this.players, dt, this.captured)
    if (this.captured[0]) b.advancePatrols(dt)
    else a.advancePatrols(dt, this.captured[1] ? undefined : b)
    this.players.forEach((g, i) => {
      if (g.caught) this.captured[i] = true
    })
    if (this.captured.every(Boolean)) a.result = b.result = GameResult.caught
    else if (a.score === a.total) a.result = b.result = GameResult.victory
    if (a.result) endEvents(this.players)
  }
  frame(i: number, preview = false) {
    const g = this.players[i]
    const {
      p,
      z,
      score,
      time,
      result,
      hidden,
      hidingSpot,
      bananas,
      ghost,
      moving,
      facing,
      elapsed,
      animal,
      costume,
      magnet,
      speed,
      slow,
      silence,
      theme,
      flash,
      message,
    } = g
    const f = g.floor
    return {
      seed: g.seed,
      duel: this.duel?.frame(i),
      sounds: this.sounds[i].splice(0),
      mode: this.mode,
      round: g.round,
      bank: g.bank,
      rules: g.rules,
      self: {
        ...(g.powerSources && { powerSources: g.powerSources }),
        calendar: g.calendar,
        mechanisms: preview
          ? g.mechanisms
          : g.mechanisms.map((list, z) => (z === g.z ? list : [])),
        motion: g.motion,
        night: g.night,
        feats: g.feats,
        kit: g.kit,
        quiet: g.quiet,
        neighborhood: g.neighborhood,
        p,
        z,
        score,
        time,
        result,
        hidden,
        hidingSpot,
        bananas,
        ghost,
        moving,
        facing,
        elapsed,
        animal,
        costume,
        magnet,
        speed,
        slow,
        silence,
        theme,
        flash,
        message,
      },
      captured: this.captured[i],
      partner: this.partner(1 - i),
      owners: g.owners.map(
        ({ enemy, ez, angle, hunt, slip, notice, heard, kind, special }) => ({
          kind,
          special,
          enemy,
          ez,
          angle,
          hunt,
          slip,
          notice,
          heard,
        }),
      ),
      floor: {
        fun: f.fun,
        items: [...f.items],
        webs: [...f.webs],
        peels: [...f.peels],
        banana: f.banana,
        key: f.key,
        unlocked: f.unlocked,
      },
    }
  }
}
export type DuoFrame = ReturnType<Duo['frame']>
