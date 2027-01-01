import { Action, type Interaction } from './actions.ts'
import { award } from './behavior.ts'
import { MessageId } from './feedback.ts'
import { W, pos } from './grid.ts'
import { settings } from './settings.ts'
import type { Mechanism } from './mechanism.ts'
import type { Scene } from './house-state.ts'
import { mobile, cycle } from './device-motion.ts'
import { scan, soundAt } from './device-signal.ts'
import { crossLine, tunnelCross, type LineHooks } from './device-crossing.ts'
import type {
  Act,
  Cycled,
  Outcome,
  SpecOf,
  Step,
  Stride,
  Touch,
} from './device-types.ts'
import type { DeviceEffect } from './device-traits.ts'
import { devices } from './catalog.generated.ts'

// One entry per device effect. The Rules type fails to compile when an
// effect from the catalog has no entry. Hooks are optional: an effect
// declares only the hooks it needs. Static flags live in device-traits.ts.
export type DeviceRule<E extends DeviceEffect = DeviceEffect> = {
  // Hooks, in the order the simulation calls them
  advance?: (s: Step<E>) => void
  interact?: (m: Mechanism, n: number) => Interaction | undefined
  act?: (g: Scene, m: Mechanism, spec: SpecOf<E>, a: Act) => Outcome | undefined
  drive?: (
    g: Scene,
    m: Mechanism,
    spec: SpecOf<E>,
    s: Stride,
    dt: number,
  ) => Stride
  scan?: (g: Scene, m: Mechanism, spec: SpecOf<E>) => void
  cross?: (
    g: Scene,
    m: Mechanism,
    spec: SpecOf<E>,
    before: number,
    n: number,
  ) => void
  touch?: (g: Scene, m: Mechanism, spec: SpecOf<E>, t: Touch) => void
}
type Rules = { [E in DeviceEffect]: DeviceRule<E> }

// `waits` holds the warning while the barrier squares are occupied.
const cycled =
  (waits: 'anchor' | 'cells' | undefined, trips = false) =>
  (s: Step<Cycled>) => {
    s.m.t += s.dt
    cycle(s.g, s.m, s.z, s.spec, waits, trips)
  }

function openTimer({ m, dt }: Step<'passage'>) {
  if (m.phase === 'open') m.t += dt
}

function sweep({ g, m, dt }: Step<'sensor'>) {
  m.t += dt
  m.angle = (2 * Math.PI * (m.t % settings(g).cycle)) / settings(g).cycle
}

function armorAdvance({ m, spec, dt }: Step<'armor'>) {
  if (m.phase === 'active') m.t += dt
  if (m.t >= spec.fall) m.phase = 'fallen'
}

function creakEnter(g: Scene, m: Mechanism, spec: SpecOf<'creak'>, n: number) {
  const r = g.motion
  if (!r.noisy && !g.quiet && g.silence <= 0) {
    r.noisy = true
    m.pulse = spec.pulse
    g.sound(spec.sound)
    soundAt(g, n, settings(g).range + spec.noise)
  }
}

const creakCrossing: LineHooks<'creak'> = {
  enter: creakEnter,
  leave: (g) => {
    if (!g.motion.noisy) award(g, 'quietFloor')
  },
}

const chocolateCrossing: LineHooks<'chocolate'> = {
  leave: (g) => {
    g.motion.chocolate = true
  },
}

const trainCrossing: LineHooks<'train'> = {
  leave: (g, m, _spec, n) => {
    const r = g.motion
    if (!m.trips || m.phase === 'active') return
    const side = Math.abs(m.cells[1] - m.cells[0]) === W ? 1 : W
    if (Math.abs(n - r.entry) === 2 * side) award(g, 'train')
  },
}

function armorTouch(g: Scene, m: Mechanism, spec: SpecOf<'armor'>, t: Touch) {
  if (m.phase !== 'idle') return
  m.phase = 'active'
  m.t = 0
  m.pulse = spec.pulse
  g.sound(spec.sound)
  soundAt(g, t.n, settings(g).range + spec.noise)
  award(g, 'armor')
}

function flourTouch(g: Scene, _m: Mechanism, spec: SpecOf<'flour'>, t: Touch) {
  if (!t.entered) return
  g.motion.flour = settings(g).steps
  g.sound(spec.sound)
}

function chocolateTouch(
  g: Scene,
  _m: Mechanism,
  spec: SpecOf<'chocolate'>,
  t: Touch,
) {
  if (!t.entered || g.motion.sticky) return
  g.motion.sticky = spec.sticky
  g.sound(spec.sound)
}

function jetPush(g: Scene, m: Mechanism, spec: SpecOf<'jet'>) {
  if (m.phase !== 'active' || g.motion.jet) return
  g.motion.jet = spec.immunity
  const d = settings(g).jet / 100
  g.displace(d * Math.cos(m.angle), d * Math.sin(m.angle))
  m.pulse = spec.pulse
}

function stepSound(
  g: Scene,
  _m: Mechanism,
  spec: SpecOf<'belt' | 'wet'>,
  t: Touch,
) {
  if (t.n !== t.old) g.sound(spec.sound)
}

function beltDrive(
  _g: Scene,
  m: Mechanism,
  spec: SpecOf<'belt'>,
  s: Stride,
): Stride {
  const along = s.x * Math.cos(m.angle) + s.y * Math.sin(m.angle)
  return {
    ...s,
    speed: s.speed * (1 + (spec.boost * along) / Math.hypot(s.x, s.y)),
  }
}

function wetDrive(
  g: Scene,
  _m: Mechanism,
  _spec: SpecOf<'wet'>,
  s: Stride,
  dt: number,
) {
  const r = g.motion
  if (!r.vx && !r.vy) return s
  const weight = (settings(g).slide / 100) ** (dt * 60)
  return {
    ...s,
    x: s.x + (r.vx - s.x) * weight,
    y: s.y + (r.vy - s.y) * weight,
  }
}

function passageInteract(m: Mechanism, n: number): Interaction | undefined {
  if (!m.cells.includes(n)) return undefined
  return m.phase === 'open' ? Action.crossPassage : Action.revealPassage
}

function passageAct(g: Scene, m: Mechanism, _spec: SpecOf<'passage'>, a: Act) {
  if (a.what === Action.revealPassage) {
    m.phase = 'open'
    m.t = 0
    award(g, 'royal')
  } else if (a.what === Action.crossPassage) {
    g.p = pos(a.target)
    g.grace = 0.9
    g.pulse = 0
  } else return undefined
  return 'feedback'
}

function springAct(g: Scene, _m: Mechanism, spec: SpecOf<'spring'>, a: Act) {
  if (a.what !== Action.jump) return undefined
  if (!a.clear()) {
    g.message = MessageId.occupied
    g.flash = 1
    return 'silent'
  }
  g.motion.jump = spec.jump
  g.motion.from = a.n
  g.motion.to = a.target
  g.moving = false
  return 'feedback'
}

const rules: Rules = {
  vacuum: { advance: mobile },
  car: { advance: mobile },
  creak: {
    cross: (g, m, spec, before, n) =>
      crossLine(g, m, spec, before, n, creakCrossing),
  },
  gate: { advance: cycled('cells') },
  belt: { drive: beltDrive, touch: stepSound },
  sensor: { scan, advance: sweep },
  passage: { interact: passageInteract, act: passageAct, advance: openTimer },
  armor: { advance: armorAdvance, touch: armorTouch },
  bridge: { advance: cycled('cells') },
  wet: { drive: wetDrive, touch: stepSound },
  jet: { advance: cycled(undefined), touch: jetPush },
  tunnel: { cross: tunnelCross },
  chocolate: {
    cross: (g, m, spec, before, n) =>
      crossLine(g, m, spec, before, n, chocolateCrossing),
    touch: chocolateTouch,
  },
  flour: { touch: flourTouch },
  train: {
    advance: cycled('anchor', true),
    cross: (g, m, spec, before, n) =>
      crossLine(g, m, spec, before, n, trainCrossing),
  },
  spring: {
    interact: (m, n) => (m.n === n ? Action.jump : undefined),
    act: springAct,
  },
}

export const deviceRules = rules

export function ruleOf(kind: keyof typeof devices): DeviceRule {
  return deviceRules[devices[kind].effect] as DeviceRule
}
