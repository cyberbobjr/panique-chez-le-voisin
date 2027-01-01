import { award } from './behavior.ts'
import { alert, wakeDog } from './hearing.ts'
import { at, sheltered } from './device-geometry.ts'
import { distance, pos } from './grid.ts'
import type { Mechanism } from './mechanism.ts'
import type { Scene } from './house-state.ts'
import type { SpecOf } from './device-types.ts'
import { settings } from './settings.ts'

export const sensorBeam = 0.22

// Noise wakes the dog and alerts owners standing within the radius.
export function soundAt(g: Scene, n: number, radius: number) {
  wakeDog(g, g.z, n, radius)
  const q = pos(n)
  for (const o of g.owners)
    if (o.ez === g.z && distance(o.enemy, q) <= radius) alert(o, n)
}

export function sensorRange(g: Scene, m: Mechanism, angle: number) {
  return g.rayDistance(
    { ez: g.z, enemy: m.p },
    Math.cos(angle),
    Math.sin(angle),
    settings(g).range,
  )
}

export function scan(g: Scene, m: Mechanism, spec: SpecOf<'sensor'>) {
  const r = g.motion,
    dx = g.p.x - m.p.x,
    dy = g.p.y - m.p.y
  const a = Math.atan2(dy, dx)
  const inRange = Math.hypot(dx, dy) <= sensorRange(g, m, a) && !sheltered(g)
  if (!inRange) {
    if (!r.spotted && r.scan >= 0 && distance(pos(r.scan), g.p) >= 1.5)
      award(g, 'laser')
    r.scan = -1
    r.spotted = false
    return
  }
  if (r.scan < 0 && g.moving) r.scan = at(g.p)
  if (
    g.ghost > 0 ||
    g.grace > 0 ||
    Math.cos(a - m.angle) < Math.cos(sensorBeam)
  )
    return
  r.spotted = true
  if (m.pulse) return
  m.pulse = spec.pulse
  g.sound(spec.sound)
  soundAt(g, at(g.p), settings(g).range + spec.noise)
}
