import { W } from '../../../shared/domain/game'
import type { Game } from '../../../shared/domain/game'
import type { Mechanism } from '../../../shared/domain/mechanism'
import { trainCars } from '../../../shared/domain/device-motion'
import { S } from './brush'
import { devices } from './catalog.generated.ts'
import { drawScanBeam } from './art-beams'
import type { Paint } from './paint'

function carSprite(index: number) {
  if (index === 0) return 'train'
  if (index === 1) return 'wagon'
  return 'caboose'
}

function gateSprite(
  active: boolean,
  warning: boolean,
  frame: number,
  kind: string,
) {
  if (active) return 'closedGate'
  if (warning) return 'warningGate' + frame
  return kind
}

function crossing(p: Paint, m: Mechanism, x: number, y: number) {
  const { stamp } = p
  const cars = trainCars(m)
  const dx = cars[0].x - cars[1].x,
    dy = cars[0].y - cars[1].y
  const angle = Math.atan2(dy, dx)
  const width = Math.hypot(dx, dy)
  const blocked = m.phase === 'active'
  if (blocked || m.phase === 'warning') {
    const opening = blocked ? 0 : 1 - Math.min(1, m.t / 0.9)
    for (const sign of [-1, 1]) {
      const shift = sign * opening * 13
      stamp(
        'crossing',
        x + shift * Math.cos(angle),
        y + shift * Math.sin(angle),
        1,
        1,
        1,
        angle + (sign < 0 ? Math.PI : 0),
      )
    }
    if (!blocked) stamp('!', x, y)
  }
  for (let i = 0; i < cars.length; i++) {
    stamp(
      carSprite(i),
      cars[i].x * S,
      cars[i].y * S,
      width,
      0.74,
      1,
      angle,
    )
  }
}

export function drawMechanisms(p: Paint, g: Game, t: number) {
  const { stamp, reduce } = p
  const frame = Math.floor(t * 7) % 3
  for (const m of g.mechanisms[g.z]) {
    const { angle, cells, phase, pulse } = m
    const kind = devices[m.kind].style
    const active = phase === 'active',
      warning = phase === 'warning'
    const x = m.p.x * S,
      y = m.p.y * S
    const last = cells[cells.length - 1]
    for (const n of cells) {
      const u = ((n % W) + 0.5) * S,
        v = (Math.floor(n / W) + 0.5) * S
      switch (kind) {
        case 'wet':
          stamp('wet' + frame, u, v)
          break
        case 'tunnel':
          stamp('tunnel', u, v, 1, 1, 1, angle)
          if (n === m.n || n === last)
            stamp('mouth', u, v, 1, 1, 1, n === m.n ? angle : angle + Math.PI)
          else if (frame === 1) stamp('sparkle', u + 6, v - 4)
          break
        case 'belt':
          stamp('belt' + frame, u, v, 1, 1, 1, angle)
          break
        case 'train':
          stamp('rails', u, v, 1, 1, 1, angle)
          break
        case 'car':
          stamp('lane', u, v, 1, 1, 0.72, angle)
          stamp('chevron', u, v, 0.7, 0.7, 0.72, angle)
          break
        case 'passage': {
          const opening = phase === 'open' && m.t < 0.5 && !reduce.matches
          const scale = opening ? 0.4 + 1.2 * m.t : 1
          stamp(phase === 'open' ? 'revealed' : kind, u, v, scale, 1)
          if (phase === 'open') stamp('sparkle', u + 10, v - 11 + frame)
          break
        }
        case 'spring':
          if (n === m.n) {
            const s = pulse > 0.5 && !reduce.matches ? 0.82 : 1
            stamp('spring', u, v, s, s)
          } else if (n === last) stamp('landing', u, v)
          else stamp('chevron', u, v, 0.6, 0.6, 0.65, angle)
          break
        case 'gate':
          stamp(
            gateSprite(active, warning, frame, kind),
            u,
            v,
            1,
            1,
            1,
            angle,
          )
          if (warning) stamp('!', u, v)
          if (active) stamp('stop', u, v, 0.65, 0.65)
          break
        case 'bridge': {
          stamp('moat' + frame, u, v, 1, 1, 1, angle)
          const progress =
            !reduce.matches && (active || phase === 'recovery')
              ? Math.min(1, m.t / 0.35)
              : 1
          const length = active ? 1 - progress : progress
          if (length > 0)
            stamp('bridge', u, v, length, 1, 1, angle + Math.PI / 2)
          if (warning) stamp('!', u, v)
          if (active) stamp('stop', u, v, 0.75, 0.75)
          break
        }
        case 'chocolate':
        case 'flour':
        case 'creak':
          stamp(kind, u, v)
          break
        case 'jet': {
          stamp('nozzle', u, v, 1, 1, 1, angle)
          if (active || phase === 'recovery')
            stamp((active ? 'spray' : 'drops') + frame, u, v, 1, 1, 1, angle)
          else stamp('drop', u + 10 * Math.cos(angle), v + 10 * Math.sin(angle))
          if (warning) stamp('jetWarning', u - 16, v - 14)
          break
        }
        case 'armor': {
          const tilt =
            active && !reduce.matches
              ? 0.3 * Math.sin(m.t * 25) + Math.max(0, m.t - 0.27) * 4
              : 0
          stamp(phase === 'fallen' ? phase : kind, u, v, 1, 1, 1, tilt)
          break
        }
      }
    }
    if (kind === 'train') crossing(p, m, x, y)
    else if (kind === 'sensor') {
      drawScanBeam(p, g, m)
      stamp(kind, x, y, 1, 1, 1, angle)
      if (pulse > 0) stamp('!', x, y - 25)
    } else if (kind === 'vacuum' || kind === 'car') {
      const scale =
        m.temporary && !reduce.matches
          ? Math.min(
              1,
              0.6 +
                Math.min(
                  g.calendar.duration - g.calendar.left,
                  g.calendar.left,
                ),
            )
          : 1
      stamp(kind === 'car' ? kind : kind + frame, x, y, scale, scale, 1, angle)
      if (pulse) stamp('sparkle', x, y - 17)
    }
    if (pulse && (kind === 'creak' || kind === 'armor' || kind === 'passage')) {
      const scale = reduce.matches ? 0.75 : 0.52 + 0.6 - pulse
      stamp(
        kind === 'passage' ? '#fff4c4' : '#ff7b32',
        x,
        y,
        scale,
        scale,
        Math.min(1, pulse * 3),
      )
    }
  }
}
