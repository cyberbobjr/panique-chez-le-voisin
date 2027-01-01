import type { Floor, Game } from '../../shared/domain/game.ts'
import type { Owner } from '../../shared/domain/owner.ts'
import type { Mechanism } from '../../shared/domain/mechanism.ts'
import type { Props } from '../../shared/domain/floor.ts'
import { extended } from '../../shared/domain/layout.ts'
import { legacyMessage } from '../../shared/application/feedback-codec.ts'
import {
  SCHEMA,
  type Point,
  type SaveCalendar,
  type SaveDog,
  type SaveFeats,
  type SaveFile,
  type SaveFloor,
  type SaveGame,
  type SaveKit,
  type SaveMechanism,
  type SaveMotion,
  type SaveNeighborhood,
  type SaveOwner,
  type SaveProps,
  type SaveSpecial,
  type SaveTrace,
} from './snapshot-format.ts'

// Each builder lists the fields it saves. Renaming or moving a field breaks
// the compile here, so the format cannot change without an explicit edit.
const point = (p: Point): Point => ({ x: p.x, y: p.y })

function saveFeats(f: Game['feats']): SaveFeats {
  return {
    hides: f.hides,
    escapes: f.escapes,
    traps: f.traps,
    tricks: f.tricks,
    treasures: f.treasures,
    mission: f.mission,
  }
}

function saveKit(k: Game['kit']): SaveKit {
  return { box: k.box, toy: k.toy, soap: k.soap, treat: k.treat }
}

function saveTrace(t: Game['neighborhood']['tracks'][number]): SaveTrace {
  return {
    x: t.x,
    y: t.y,
    z: t.z,
    id: t.id,
    left: t.left,
    life: t.life,
    flour: t.flour,
  }
}

function saveDog(d: NonNullable<Game['neighborhood']['dog']>): SaveDog {
  return {
    p: point(d.p),
    z: d.z,
    angle: d.angle,
    phase: d.phase,
    left: d.left,
    cooldown: d.cooldown,
    target: d.target,
    waypoint: d.waypoint,
    trail: d.trail,
  }
}

function saveNeighborhood(n: Game['neighborhood']): SaveNeighborhood {
  return {
    dog: n.dog === null ? null : saveDog(n.dog),
    tracks: n.tracks.map(saveTrace),
    scents: n.scents.map(saveTrace),
    treat: n.treat,
    awards: [...n.awards],
    serial: n.serial,
  }
}

function saveSpecial(s: Owner['special']): SaveSpecial {
  return {
    phase: s.phase,
    left: s.left,
    cooldown: s.cooldown,
    focus: s.focus,
    job: s.job,
    trail: s.trail,
    escaped: s.escaped,
  }
}

function saveOwner(o: Owner): SaveOwner {
  return {
    kind: o.kind,
    special: saveSpecial(o.special),
    enemy: point(o.enemy),
    angle: o.angle,
    target: o.target,
    ez: o.ez,
    goalZ: o.goalZ,
    hunt: o.hunt,
    notice: o.notice,
    heard: o.heard,
    destination: o.destination,
    waypoint: o.waypoint,
    slip: o.slip,
    second: o.second,
  }
}

function saveProps(p: Props): SaveProps {
  return {
    tv: p.tv,
    alarm: p.alarm,
    box: p.box,
    toy: p.toy,
    soap: p.soap,
    gold: p.gold,
    door: p.door,
    mate: p.mate,
    screen: p.screen,
    ring: p.ring,
    closed: p.closed,
    decoy: p.decoy,
    puddle: p.puddle,
    bubbles: p.bubbles,
    victims: p.victims,
  }
}

// Tiles, rooms and trip routes are rebuilt from the seed on load.
function saveFloor(f: Floor): SaveFloor {
  return {
    fun: saveProps(f.fun),
    items: [...f.items],
    up: f.up,
    down: f.down,
    vents: [f.vents[0], f.vents[1]],
    chest: f.chest,
    key: f.key,
    banana: f.banana,
    webs: [...f.webs],
    peels: [...f.peels],
    unlocked: f.unlocked,
  }
}

function saveMechanism(m: Mechanism): SaveMechanism {
  return {
    kind: m.kind,
    n: m.n,
    cells: [...m.cells],
    p: point(m.p),
    angle: m.angle,
    phase: m.phase,
    t: m.t,
    pulse: m.pulse,
    temporary: m.temporary,
    trips: m.trips,
  }
}

function saveMotion(m: Game['motion']): SaveMotion {
  return {
    vx: m.vx,
    vy: m.vy,
    bump: m.bump,
    immunity: m.immunity,
    sticky: m.sticky,
    chocolate: m.chocolate,
    flour: m.flour,
    floured: m.floured,
    jet: m.jet,
    jump: m.jump,
    from: m.from,
    to: m.to,
    entry: m.entry,
    crossing: m.crossing,
    noisy: m.noisy,
    scan: m.scan,
    spotted: m.spotted,
    patch: m.patch,
  }
}

function saveCalendar(c: Game['calendar']): SaveCalendar {
  return {
    phase: c.phase,
    kind: c.kind,
    left: c.left,
    duration: c.duration,
    serial: c.serial,
    earned: c.earned,
    collected: c.collected,
    items: c.items.map((i) => ({
      z: i.z,
      n: i.n,
      taken: i.taken,
      pop: i.pop,
    })),
    lived: c.lived,
    darkFinish: c.darkFinish,
  }
}

export function gameSave(g: Game): SaveGame {
  return {
    started: g.started,
    wonRecorded: g.wonRecorded,
    feats: saveFeats(g.feats),
    neighborhood: saveNeighborhood(g.neighborhood),
    kit: saveKit(g.kit),
    night: g.night,
    theme: g.theme,
    mode: g.mode,
    generator: g.generator,
    mechanisms: g.mechanisms.map((list) => list.map(saveMechanism)),
    motion: saveMotion(g.motion),
    calendar: saveCalendar(g.calendar),
    animal: g.animal,
    costume: g.costume,
    bananas: g.bananas,
    slow: g.slow,
    bonusCoins: g.bonusCoins,
    owners: g.owners.map(saveOwner),
    hidingSpot: g.hidingSpot,
    difficulty: g.difficulty,
    seed: g.seed,
    floors: g.floors.map(saveFloor),
    z: g.z,
    p: point(g.p),
    score: g.score,
    rules: g.rules,
    time: g.time,
    speed: g.speed,
    ghost: g.ghost,
    magnet: g.magnet,
    silence: g.silence,
    flash: g.flash,
    message: legacyMessage(g.message, g.z),
    hidden: g.hidden,
    facing: g.facing,
    moving: g.moving,
    quiet: g.quiet,
    pulse: g.pulse,
    round: g.round,
    bank: g.bank,
    // Engine fields are saved too: the footstep stride and the read-only generator state.
    stride: g.stride,
    elapsed: g.elapsed,
    result: g.result,
    grace: g.grace,
    randomState: g.randomState,
    powerSources: g.powerSources,
  }
}

export function saveOf(g: Game): SaveFile {
  return {
    schema: SCHEMA,
    game: gameSave(g),
    ...(extended(g.layout) && { layout: g.layout }),
  }
}
