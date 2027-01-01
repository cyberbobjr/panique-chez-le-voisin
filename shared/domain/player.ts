// One player's seat in a house: body, cues, kit, clocks and score. Rules read
// and change this slice; Game implements it and adds the house it shares.
import type { Interaction } from './actions.ts'
import type { Owner } from './owner.ts'
import type { Pickup, Sources } from './supplies.ts'
import type { Result } from './feedback.ts'
import type { Rewards } from './achievements.ts'
import type { Walker } from './walker.ts'
import type { Feedback } from './feedback.ts'

export type Kit = { box: boolean; toy: boolean; soap: boolean; treat: boolean }

export interface Player extends Walker, Feedback, Rewards {
  bank: number
  kit: Kit
  night: boolean
  animal: number
  costume: number
  bananas: number
  bonusCoins: number
  slow: number
  magnet: number
  speed: number
  powerSources?: Sources
  hidingSpot: number
  facing: number
  elapsed: number
  score: number
  time: number
  result: Result
  readonly sight: number
  readonly beam: number
  readonly alertness: number
  readonly hearing: number
  readonly caught: boolean
  peer?: Player
  ray(o: Owner, angle: number, limit?: number): number
  rayDistance(
    o: Pick<Owner, 'ez' | 'enemy'>,
    dx: number,
    dy: number,
    limit?: number,
  ): number
  interaction(): Interaction
  action(): void
  receive(item: Pickup): void
  displace(dx: number, dy: number): void
  random(n: number): number
  advancePlayer(
    dt: number,
    dx: number,
    dy: number,
    deferCollection?: boolean,
  ): boolean
}
