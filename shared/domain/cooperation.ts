// Two players of one house who share a score and a clock. A captured partner
// waits to be rescued by the other player.
import type { Scene } from './house-state.ts'
import { GameResult } from './feedback.ts'
import { cell, distance, paths, type Point } from './grid.ts'
import { sheltered } from './device-geometry.ts'
import { endEvents } from './events.ts'
import type { Input, TickStrategy } from './tick.ts'

export type Partner = {
  respawn?: number
  jump?: number
  sticky?: number
  sheltered?: boolean
  p: Point
  z: number
  animal: number
  costume: number
  boxed: boolean
  hidden: boolean
  captured: boolean
}

// What the other player sees of one seat. `respawn` comes from the duel only.
export function partnerView(
  players: Scene[],
  captured: boolean[],
  i: number,
  respawn?: number[],
): Partner {
  const g = players[i]
  const { p, z, animal, costume, hidden } = g
  return {
    p,
    z,
    animal,
    costume,
    hidden,
    boxed: g.kit.box,
    captured: captured[i],
    respawn: respawn?.[i],
    jump: g.motion.jump,
    sticky: g.motion.sticky,
    sheltered: sheltered(g),
  }
}

export function canRescue(g: Scene, other: Partner) {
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

export class Cooperation implements TickStrategy {
  readonly players: Scene[]
  readonly captured: boolean[]

  constructor(players: Scene[], captured: boolean[]) {
    this.players = players
    this.captured = captured
  }

  begin() {
    return !this.players[0].result
  }

  clock(dt: number) {
    const [a, b] = this.players
    a.time = Math.max(0, a.time - dt)
    if (a.time) return true
    a.result = b.result = GameResult.timeout
    endEvents(this.players)
    return false
  }

  // The players share one score and clock, so no value is copied between them.
  move(dt: number, inputs: Input[]) {
    for (const [i, g] of this.players.entries()) {
      const input = inputs[i],
        other = this.players[1 - i]
      if (this.captured[i]) {
        g.elapsed += dt
        continue
      }
      if (input.action) {
        if (canRescue(g, partnerView(this.players, this.captured, 1 - i))) {
          this.captured[1 - i] = false
          g.grace = other.grace = 2
        } else g.action()
      }
      g.advancePlayer(dt, input.x, input.y)
    }
  }

  settledEarly() {
    return false
  }

  // A captured player's partner patrols alone.
  patroller() {
    return this.captured[0] ? 1 : 0
  }

  settle() {
    const [a, b] = this.players
    this.players.forEach((g, i) => {
      if (g.caught) this.captured[i] = true
    })
    if (this.captured.every(Boolean)) a.result = b.result = GameResult.caught
    else if (a.score === a.total) a.result = b.result = GameResult.victory
  }

  finished() {
    return !!this.players[0].result
  }
}
