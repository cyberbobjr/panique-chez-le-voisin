import type { Game } from '../../../shared/domain/game'
import { S } from './brush'
import { fillColors, lineColors } from './atlas'
import { asleep } from '../../../shared/domain/behavior'
import { sensorRange, sensorBeam } from '../../../shared/domain/device-signal'
import type { Mechanism } from '../../../shared/domain/mechanism'
import type { Paint } from './paint'

type Owner = Game['owners'][number]

export function drawSightCones(p: Paint, g: Game) {
  for (const o of g.owners)
    if (o.ez === g.z && o.slip <= 0 && !asleep(o)) drawBeam(p, g, o)
}

// Hunting owners use the first colour pair, second-floor owners the second, others the third.
function beamIndex(o: Owner) {
  if (o.hunt > 0) return 0
  return o.second ? 1 : 2
}

function drawBeam(p: Paint, g: Game, o: Owner) {
  const { rays } = p
  const x = o.enemy.x * S,
    y = o.enemy.y * S
  rays[0].x = x
  rays[0].y = y
  for (let i = 1; i < rays.length; i++) {
    const a = o.angle + g.beam * ((2 * (i - 1)) / (rays.length - 2) - 1)
    const dx = Math.cos(a),
      dy = Math.sin(a),
      d = g.rayDistance(o, dx, dy) * S
    rays[i].x = x + dx * d
    rays[i].y = y + dy * d
  }
  const index = beamIndex(o)
  const fill = fillColors[index + (g.night && index ? 2 : 0)],
    line = lineColors[index]
  p.cone(rays, fill, line)
}

export function drawScanBeam(p: Paint, g: Game, m: Mechanism) {
  const { rays } = p
  const x = m.p.x * S,
    y = m.p.y * S
  rays[0].x = x
  rays[0].y = y
  for (let i = 1; i < rays.length; i++) {
    const angle = m.angle + sensorBeam * ((2 * (i - 1)) / (rays.length - 2) - 1)
    const d = sensorRange(g, m, angle) * S
    rays[i].x = x + d * Math.cos(angle)
    rays[i].y = y + d * Math.sin(angle)
  }
  p.cone(rays, '#f4498c7d', '#ffdbec')
}
