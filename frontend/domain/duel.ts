import type { Input } from './duo.ts'
import { advanceEvents, endEvents } from './events.ts'
import { Game } from './game.ts'
import { distance, pos, start, W } from './grid.ts'
import { advanceMechanisms } from './mechanics.ts'
import { collect, type Claim, type Decide } from './pickups.ts'
import { duelSettings, modeFor, type Rules } from './rules.ts'
import { powerFor } from './supplies.ts'

export type DuelResult = {
  winner: number | null
  reason: 'coins' | 'timeout' | 'forfeit'
}

// Rebuild only when the selected solo mode would generate a different cast
// or clock. Send these same effective rules to clients reconstructing the map.
export function duelLead(mode: number, rules: Rules, lead: Game) {
  if (![0, 1, 2, 4].includes(mode) || mode !== lead.mode)
    throw new RangeError('duel.mode')
  const { seconds } = duelSettings(rules)
  if (lead.owners.length === 1 && lead.duration === seconds) return lead
  const config = { ...modeFor(rules, mode), seconds, owners: 1 }
  const effective = { ...rules }
  if (mode === 4) effective.surprises = config
  else {
    effective.modes = [0, 1, 2].map((i) => modeFor(rules, i))
    effective.modes[mode] = config
  }
  const game = new Game(mode, lead.seed, 1, 0, effective, [], lead.theme)
  game.night = lead.night
  game.animal = lead.animal
  game.costume = lead.costume
  return game
}

// Independent of floor generation, connection order and the arrival of inputs.
function draw(seed: number) {
  let x = Math.imul(seed ^ (seed >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return x ^ (x >>> 16)
}

function remaining(time: number, dt: number) {
  // Snap the residue of fractional ticks at whole seconds. Otherwise even the
  // 60 Hz simulation can display an extra second or miss the maximum timeout.
  const left = Math.max(0, time - dt)
  const whole = Math.round(left)
  return Math.abs(left - whole) < 1e-9 ? whole : left
}

export class Duel {
  result: DuelResult | null = null
  readonly respawn = [0, 0]
  readonly immunity = [0, 0]
  private readonly players: Game[]
  private readonly captured: boolean[]
  private readonly settings: ReturnType<typeof duelSettings>
  private readonly starts: number[]
  private readonly priority: Record<Claim, number>
  private first: number

  constructor(players: Game[], captured: boolean[]) {
    this.players = players
    this.captured = captured
    const [lead] = players
    this.settings = { ...duelSettings(lead.rules) }
    const bits = draw(lead.seed)
    this.starts = bits & 1 ? [start, start - W] : [start - W, start]
    this.priority = {
      coin: (bits >>> 1) & 1,
      power: (bits >>> 2) & 1,
      floor: (bits >>> 3) & 1,
      event: (bits >>> 4) & 1,
    }
    this.first = (bits >>> 5) & 1
    for (const [i, g] of players.entries()) {
      g.p = pos(this.starts[i])
      g.time = this.settings.seconds
    }
    for (const floor of lead.floors)
      for (const [n, item] of floor.items)
        if (item !== 'coin' && 'instant' in powerFor(item).effect)
          floor.items.delete(n)
  }

  // For equal distances, alternate each category separately. Picking a tied
  // balloon cannot change who will take an equally contested last coin.
  private decide: Decide = (kind, target) => {
    const [a, b] = this.players
    const gap = distance(a.p, target) - distance(b.p, target)
    if (Math.abs(gap) > 1e-9) return gap < 0 ? 0 : 1
    const winner = this.priority[kind]
    this.priority[kind] = 1 - winner
    return winner
  }

  frame(i: number) {
    const g = this.players[i]
    return {
      scores: this.players.map((p) => p.score),
      earned: g.score + g.bonusCoins,
      respawn: [...this.respawn],
      immunity: [...this.immunity],
      result: this.result,
    }
  }

  private finish(reason: DuelResult['reason'], loser?: number) {
    const [a, b] = this.players
    let winner: number | null = null
    if (loser !== undefined) winner = 1 - loser
    else if (a.score !== b.score) winner = a.score > b.score ? 0 : 1
    this.result = { winner, reason }
    endEvents(this.players)
  }

  forfeit(loser: number) {
    if (!this.result && (loser === 0 || loser === 1))
      this.finish('forfeit', loser)
  }

  private move(i: number, dt: number, input: Input) {
    const g = this.players[i]
    if (this.captured[i]) {
      g.advanceTimers(dt)
      const wait = this.respawn[i]
      this.respawn[i] = remaining(wait, dt)
      if (!this.respawn[i]) {
        this.captured[i] = false
        g.respawnAt(this.starts[i])
        this.immunity[i] = remaining(
          this.settings.immunity,
          Math.max(0, dt - wait),
        )
      }
      return false
    }
    this.immunity[i] = remaining(this.immunity[i], dt)
    if (input.action) g.action()
    return g.advancePlayer(dt, input.x, input.y, true)
  }

  tick(dt: number, inputs: Input[]) {
    if (this.result || dt <= 0) return
    const [a, b] = this.players
    a.time = b.time = remaining(a.time, dt)
    if (!a.time) return this.finish('timeout')
    advanceMechanisms(this.players, dt)
    // Alternate the first actor for shared interactions and patrol target ties.
    const first = this.first,
      second = 1 - first
    this.first = second
    const ready = this.move(first, dt, inputs[first])
    const other = this.move(second, dt, inputs[second])
    if (ready && other && a.z === b.z) collect(a, b, this.decide)
    else {
      if (ready) collect(this.players[first])
      if (other) collect(this.players[second])
    }
    advanceEvents(this.players, dt, this.captured, this.decide)
    if (a.score + b.score === a.total) return this.finish('coins')
    // On the empty middle floor, retain a valid stairs target across turns.
    // Alternating destinations here would invalidate the path every tick.
    const owner = a.owners[0]
    const keepRoute =
      a.z !== b.z &&
      a.z !== owner.ez &&
      b.z !== owner.ez &&
      this.players[second].z === owner.goalZ &&
      !this.captured[second]
    const patrol = this.captured[first] || keepRoute ? second : first
    this.players[patrol].advancePatrols(
      dt,
      this.captured[1 - patrol] ? undefined : this.players[1 - patrol],
    )
    for (const [i, g] of this.players.entries()) {
      if (this.captured[i] || this.immunity[i] || !g.caught) continue
      this.captured[i] = true
      this.respawn[i] = this.settings.respawn
      g.grace = this.settings.respawn
      g.moving = g.quiet = false
    }
  }
}
