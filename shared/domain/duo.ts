import { animals, costumes } from './profile.ts'
import { Game } from './game.ts'
import type { Rules } from './rules.ts'
import { GameMode } from './modes.ts'
import { Duel, duelLead } from './duel.ts'
import { Cooperation, partnerView } from './cooperation.ts'
import { tickHouse, type Input } from './tick.ts'

export { canRescue, type Partner } from './cooperation.ts'
export type { Input } from './tick.ts'
export type PlayStyle = 'coop' | 'duel'
export const still = (): Input => ({ x: 0, y: 0, action: false })
// Preview hides the mechanisms of every floor but the current one.
function visibleMechanisms(g: Game) {
  return g.mechanisms.map((list, z) => (z === g.z ? list : []))
}

export class Duo {
  private sounds: string[][] = [[], []]
  readonly style: PlayStyle
  readonly duel?: Duel
  players: Game[]
  captured = [false, false]
  mode: number
  private readonly cooperation: Cooperation
  constructor(
    mode: number,
    rules: Rules,
    lead = new Game({ difficulty: mode, round: 1, bank: 0, rules }),
    style: PlayStyle = 'coop',
  ) {
    this.mode = mode
    this.style = style
    if (style === 'duel') lead = duelLead(mode, rules, lead)
    const guest = Game.partnerOf(lead, style === 'coop')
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
    this.cooperation = new Cooperation(this.players, this.captured)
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
  partner(i: number) {
    return partnerView(this.players, this.captured, i, this.duel?.respawn)
  }
  next() {
    const next = new Duo(GameMode.Challenge, this.players[0].rules, this.players[0].nextHouse())
    next.dress(1, this.players[1].animal, this.players[1].costume)
    return next
  }
  forfeit(loser: number) {
    this.duel?.forfeit(loser)
  }
  tick(dt: number, inputs: Input[]) {
    if (this.duel) return this.duel.tick(dt, inputs)
    tickHouse(this.cooperation, dt, inputs)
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
        mechanisms: preview ? g.mechanisms : visibleMechanisms(g),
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
