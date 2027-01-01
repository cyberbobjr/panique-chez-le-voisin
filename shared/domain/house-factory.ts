// Builds the floors and patrol owners of a house. Both use only the seeded
// generator passed in, so a house stays identical for the same seed.
import { generateFloor, type Floor } from './floor.ts'
import { distance, at, pos, type Point } from './grid.ts'
import { GameMode } from './modes.ts'
import { profile } from './behavior.ts'
import { attribute, type Kind } from './neighbors.ts'
import { Owner } from './owner.ts'
import { balanceSupplies } from './supplies.ts'

// Challenge rounds climb one tier per round pair (capped at three); the other
// modes use their own number, and Surprises starts at the second floor tier.
export function houseDifficulty(mode: number, round: number): number {
  if (round) return Math.min(2, Math.floor((round - 1) / 2))
  return mode === GameMode.Surprises ? 1 : mode
}

// Each floor reuses the stairs of the floor below, so the stairs line up.
export function generateFloors(
  random: (limit: number) => number,
  difficulty: number,
  house: { secret: boolean; seed: number; baseCount: number },
): Floor[] {
  const floors: Floor[] = []
  for (let i = 0; i <= difficulty; i++)
    floors.push(
      generateFloor(
        random,
        difficulty,
        house.secret,
        house.seed,
        floors[i - 1]?.up,
        house.baseCount,
      ),
    )
  return floors
}

// Each owner takes its resident kind. Napping residents start asleep.
export function castResidents(owners: Owner[], kinds: Kind[]) {
  for (const [i, owner] of owners.entries()) {
    owner.kind = kinds[i]
    if (profile(owner.kind).nap)
      owner.special.left = attribute(owner.kind, 'awake')
  }
}

// Stocks every floor with supplies and hazards. Only generator 3 houses use it.
export function stockFloors(
  floors: Floor[],
  theme: number,
  difficulty: number,
  powerLimit: number,
  gap: number,
  seed: number,
) {
  floors.forEach((f, z) =>
    balanceSupplies(f, theme, difficulty, z, powerLimit, gap, seed),
  )
}

// The first two patrols are fixed. Extra ones spread across walkable cells
// far from the start, without consuming the map RNG.
export function placePatrols(
  count: number,
  tiles: Floor['tiles'],
  start: Point,
): Owner[] {
  const owners = [new Owner()]
  if (count < 2) return owners
  owners.push(new Owner(true))
  for (let i = 2; i < count; i++) {
    const o = new Owner(i % 2 === 1)
    let best = -1
    tiles.forEach((tile, n) => {
      if (tile || distance(pos(n), start) <= 7) return
      const gap = Math.min(
        ...owners.map((other) => distance(other.enemy, pos(n))),
      )
      if (gap > best) {
        best = gap
        o.enemy = pos(n)
      }
    })
    o.target = at(owners[i - 2].enemy)
    owners.push(o)
  }
  return owners
}
