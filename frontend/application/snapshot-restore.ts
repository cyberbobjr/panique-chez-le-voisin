import { readMessage } from '../../shared/application/feedback-codec.ts'
import { repairable } from '../../shared/domain/interactions.ts'
import { validLayout, extended, type Layout } from '../../shared/domain/layout.ts'
import { powers, events, residents } from '../../shared/domain/catalog.generated.ts'
import { isHouse } from '../../shared/domain/houses.ts'
import { kinds, attribute } from '../../shared/domain/neighbors.ts'
import { newSpecial } from '../../shared/domain/owner.ts'
import { missions } from '../../shared/domain/mischief.ts'
import { GameMode } from '../../shared/domain/modes.ts'
import { validRules } from '../../shared/domain/rules.ts'
import { animals, costumes } from '../../shared/domain/profile.ts'
import { Game, W, H, cell } from '../../shared/domain/game.ts'
import type { EventKind } from '../../shared/domain/calendar.ts'
import { check, scalars } from './snapshot-check.ts'
import { restoreHouse, restoreNeighborhood } from './snapshot-house.ts'
import type { SaveFile, SaveGame } from './snapshot-format.ts'

// Checks the settings that decide which house is generated. Runs before the
// house is built, so an invalid save never reaches the generator.
function checkHeader(s: SaveGame, layout: Layout) {
  check(
    validRules(s.rules) &&
      [0, 1, 2].includes(s.difficulty) &&
      Number.isSafeInteger(s.round) &&
      s.round >= 0 &&
      Number.isSafeInteger(s.seed),
  )
  check(
    [1, 2, 3].includes(s.generator) &&
      (Object.values(GameMode) as number[]).includes(s.mode) &&
      (s.mode === GameMode.Challenge) === s.round > 0 &&
      Number.isInteger(s.theme) &&
      isHouse(s.theme) &&
      (s.generator !== 1 || s.theme < 4) &&
      (s.mode !== GameMode.Surprises || s.generator >= 2),
  )
  check(validLayout(layout) && (!extended(layout) || s.generator === 3))
}

// Rebuilds the house from the seed, then checks each saved section against it
// before applying the saved values. The origin schema says which sections the
// save stores: props from schema 3, the house state only from schema 5.
export function restore(origin: number, file: SaveFile): Game {
  const s = file.game
  const layout = file.layout as Layout
  checkHeader(s, layout)
  const g = new Game({
    difficulty: s.mode,
    seed: s.seed,
    round: s.round,
    bank: s.bank,
    rules: s.rules,
    previous: [],
    theme: s.theme,
    generator: s.generator,
    limits: layout,
  })
  check(
    g.difficulty === s.difficulty &&
      g.owners.length === s.owners.length &&
      g.floors.length === s.floors.length,
  )
  restoreNeighborhood(
    g,
    s.neighborhood,
    origin === 5 &&
      s.calendar?.phase === 'active' &&
      events[s.calendar.kind as EventKind]?.effect === 'dog',
  )
  scalars(g, s)
  // Score and clock are accessors, so the scalar copy above does not reach them.
  check(Number.isFinite(s.score) && Number.isFinite(s.time))
  g.score = s.score
  g.time = s.time
  g.message = readMessage(s.message)
  if (s.powerSources !== undefined) {
    check(
      s.powerSources &&
        typeof s.powerSources === 'object' &&
        !Array.isArray(s.powerSources),
    )
    for (const [timer, id] of Object.entries(s.powerSources)) {
      check(typeof id === 'string' && Object.hasOwn(powers, id))
      const effect = powers[id as keyof typeof powers].effect
      check(
        'timer' in effect &&
          effect.timer === timer &&
          g[effect.timer] > 0 &&
          powers[id as keyof typeof powers].slot < layout.powers,
      )
    }
    g.powerSources = s.powerSources
  }
  check(
    !g.result &&
      g.time > 0 &&
      g.floor &&
      Number.isInteger(g.animal) &&
      !!animals[g.animal] &&
      Number.isInteger(g.costume) &&
      !!costumes[g.costume],
  )
  const valid = (n: number) => Number.isInteger(n) && n >= 0 && n < W * H
  scalars(g.kit, s.kit)
  scalars(g.feats, s.feats)
  check(Object.values(g.feats).every((v) => Number.isSafeInteger(v) && v >= 0))
  check(g.feats.mission < missions.length)
  scalars(g.p, s.p)
  check(
    g.floor.tiles[cell(g.p.x, g.p.y)] === 0 &&
      (!g.hidden || valid(g.hidingSpot)),
  )
  g.floors.forEach((f, i) => {
    const data = s.floors[i]
    if (origin >= 3) {
      const fun = f.fun
      for (const key of ['tv', 'alarm', 'box', 'door', 'mate'] as const)
        check(data.fun[key] === fun[key])
      for (const key of ['soap', 'toy', 'gold'] as const)
        check(data.fun[key] === -1 || data.fun[key] === fun[key])
      scalars(fun, data.fun)
      for (const n of [fun.puddle, fun.decoy])
        check(n === -1 || (valid(n) && !f.tiles[n]))
      for (const [time, limit] of [
        [fun.ring, g.items.alarm.seconds],
        [fun.screen, g.items.tv.seconds],
        [fun.closed, g.items.door.seconds],
        [fun.bubbles, g.items.soap.lifetime],
      ])
        check(time >= 0 && time <= limit)
      check(
        Number.isInteger(fun.victims) && fun.victims >= 0 && fun.victims <= 255,
      )
    }
    check(
      data.items.every(
        ([n, item]) => f.items.get(n) === item && valid(n),
      ),
    )
    check(
      data.webs.every((n) => f.webs.has(n)) && data.peels.every(valid),
    )
    f.items = new Map(data.items)
    f.webs = new Set(data.webs)
    f.peels = new Set(data.peels)
    check(typeof data.unlocked === 'boolean')
    f.unlocked = data.unlocked
    if (data.key === -1) f.key = -1
    if (data.banana === -1) f.banana = -1
  })
  g.owners.forEach((o, i) => {
    check(
      kinds.includes(s.owners[i].kind) &&
        residents[s.owners[i].kind].role === 'owner',
    )
    scalars(o, s.owners[i])
    o.special = newSpecial()
    scalars(o.special, s.owners[i].special)
    const { phase, job, focus } = o.special
    const phases: readonly string[] = residents[o.kind].phases
    check(phase === 'idle' || phases.includes(phase))
    check((phase === 'repair') === (job !== ''))
    check((phase === 'inspect' || phase === 'repair') === (focus !== -1))
    check(!job || repairable(g.items, job))
    check(focus === -1 || valid(focus))
    check(
      o.special.left >= 0 &&
        o.special.left <= 15 &&
        o.special.cooldown >= 0 &&
        o.special.cooldown <= attribute(o.kind, 'inspectCooldown'),
    )
    check(Number.isSafeInteger(o.special.trail) && o.special.trail >= 0)
    scalars(o.enemy, s.owners[i].enemy)
    check(
      g.floors[o.ez].tiles[cell(o.enemy.x, o.enemy.y)] === 0 &&
        g.floors[o.goalZ] &&
        valid(o.target),
    )
    o.destination = -1
  })
  if (origin === 5) restoreHouse(g, s)
  return g
}
