import { devices } from './catalog.generated.ts'
import { W, distance, pos } from './grid.ts'
import { last } from './device-geometry.ts'
import { occupied } from './occupancy.ts'
import { settings } from './settings.ts'
import type { Scene } from './house-state.ts'
import type { Mechanism } from './mechanism.ts'
import type { Cycled, SpecOf, Step } from './device-types.ts'

// Sweeping vehicles drive between their two ends and push anyone in their lane.
export function mobile({ g, m, spec, z, players, dt }: Step<'vacuum' | 'car'>) {
  const a = pos(m.n),
    b = pos(last(m))
  const travel = (spec.speed * settings(g).speed) / 100
  m.t += dt
  if (m.t >= 3) {
    m.t %= 3
    if (!m.pulse && players.some((p) => p.z === z && distance(p.p, m.p) < 2.5))
      g.sound(spec.sound)
  }
  // In a short aisle, leave the player time to pass before driving back
  // into the same doorway. Always move away from an occupied endpoint.
  if (
    m.pulse &&
    (!distance(m.p, a) || !distance(m.p, b)) &&
    !players.some((p) => p.z === z && distance(p.p, m.p) < 0.66)
  )
    return
  let vx = Math.cos(m.angle),
    vy = Math.sin(m.angle)
  for (const p of players) {
    if (p.z !== z || p.hidden || p.motion.jump || distance(p.p, m.p) > 0.66)
      continue
    if (!m.pulse && (p.p.x - m.p.x) * vx + (p.p.y - m.p.y) * vy >= 0) {
      m.angle = Math.atan2(-vy, -vx)
      vx = -vx
      vy = -vy
      m.pulse = 0.5
      p.sound(spec.sound)
    }
    if (!p.motion.immunity) {
      p.motion.bump = spec.bump
      p.motion.immunity = spec.immunity
    }
  }
  const q = (b.x - a.x) * vx + (b.y - a.y) * vy > 0 ? b : a
  if (distance(m.p, q) <= dt * travel) {
    m.p = q
    m.angle = Math.atan2(-vy, -vx)
  } else {
    m.p.x += vx * dt * travel
    m.p.y += vy * dt * travel
  }
}

function direction(m: Mechanism) {
  const d = m.cells[1] - m.cells[0]
  if (d === 1) return 0
  if (d === -1) return Math.PI
  if (d === W) return Math.PI / 2
  return -Math.PI / 2
}

// On each shuttle trip the leading end changes. All three units move on
// the same segment and the signal remains red until the tail has cleared.
export function trainCars(m: Mechanism) {
  const center = pos(m.n),
    radius = (m.cells.length - 1) / 2
  const spacing = Math.min(0.55, radius / 4.5)
  const spec = devices[m.kind]
  if (spec.effect !== 'train') throw Error('Expected train')
  const along = m.phase === 'active' ? Math.min(1, m.t / spec.cycle.active) : 0
  const angle = direction(m) + ((m.trips ?? 0) % 2) * Math.PI
  return [0, 1, 2].map((i) => {
    const offset = -radius + (2 - i) * spacing + (radius - spacing) * 2 * along
    return {
      x: center.x + Math.cos(angle) * offset,
      y: center.y + Math.sin(angle) * offset,
    }
  })
}

// Any phase other than idle, warning or active (recovery, open, ...) uses recovery.
function phaseLength(
  phase: string,
  lengths: { idle: number; warning: number; active: number; recovery: number },
) {
  if (phase === 'idle') return lengths.idle
  if (phase === 'warning') return lengths.warning
  if (phase === 'active') return lengths.active
  return lengths.recovery
}

// `waits` names the squares a warning waits on before it can go active.
export function cycle(
  g: Scene,
  m: Mechanism,
  z: number,
  spec: SpecOf<Cycled>,
  waits: 'anchor' | 'cells' | undefined,
  trips: boolean,
) {
  const { warning, recovery, active: duration } = spec.cycle
  const active = duration === 'barrier' ? settings(g).cycle * 0.32 : duration
  const idle = settings(g).cycle - active - (warning + recovery)
  while (true) {
    const length = phaseLength(m.phase, { idle, warning, active, recovery })
    if (m.t + 1e-9 < length) return
    if (
      m.phase === 'warning' &&
      waits &&
      (waits === 'anchor'
        ? occupied(g, z, m.n)
        : m.cells.some((n) => occupied(g, z, n)))
    ) {
      m.t = length
      return
    }
    m.t = Math.max(0, m.t - length)
    if (m.phase === 'idle') {
      m.phase = 'warning'
      if (g.z === z) g.sound(spec.sound)
      else if (g.peer?.z === z) g.peer.sound(spec.sound)
    } else if (m.phase === 'warning') m.phase = 'active'
    else if (m.phase === 'active') {
      m.phase = 'recovery'
      if (trips) m.trips = (m.trips ?? 0) + 1
    } else m.phase = 'idle'
  }
}
