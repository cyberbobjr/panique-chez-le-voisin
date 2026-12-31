import { Action, type ActionId, type Interaction } from './actions.ts'
import { W, cell, distance, pos, type Game } from './game.ts'
import { alert, award, wakeDog } from './behavior.ts'
import { settings } from './settings.ts'
import type { Mechanism } from './placement.ts'
export { addVacuum, type Mechanism, type Device } from './placement.ts'

export function newMotion() {
  return {
    vx: 0,
    vy: 0,
    bump: 0,
    immunity: 0,
    sticky: 0,
    chocolate: false,
    flour: 0,
    floured: false,
    jet: 0,
    jump: 0,
    from: -1,
    to: -1,
    entry: -1,
    crossing: -1,
    noisy: false,
    scan: -1,
    spotted: false,
    patch: -1,
  }
}

const at = (p: Game['p']) => cell(p.x, p.y)
const here = (g: Game) => g.mechanisms[g.z]
const last = (m: Mechanism) => m.cells[m.cells.length - 1]
const interior = (m: Mechanism, n: number) =>
  m.kind === 'tunnel' && m.n !== n && last(m) !== n && m.cells.includes(n)

export function sheltered(g: Game) {
  return here(g).some((m) => interior(m, at(g.p)))
}

function barrier(m: Mechanism, n: number) {
  return (
    m.phase === 'active' &&
    (m.kind === 'train'
      ? m.n === n
      : (m.kind === 'gate' || m.kind === 'bridge') && m.cells.includes(n))
  )
}

export function blocked(g: Game, z: number, n: number, mover?: Game) {
  for (const m of g.mechanisms[z]) if (barrier(m, n)) return true
  return (
    (g !== mover && g.z === z && g.motion.jump > 0 && g.motion.to === n) ||
    (g.peer !== mover &&
      g.peer?.z === z &&
      g.peer.motion.jump > 0 &&
      g.peer.motion.to === n)
  )
}

export function opaque(g: Game, z: number, n: number) {
  const { closed, door, mate } = g.floors[z].fun
  if (g.generator >= 2 && closed && (n === door || n === mate)) return true
  for (const m of g.mechanisms[z])
    if (interior(m, n) || (m.kind === 'gate' && barrier(m, n))) return true
  return false
}

export function mechanicInteraction(g: Game, n: number): Interaction {
  for (const m of here(g)) {
    if (m.kind === 'spring' && m.n === n) return Action.jump
    if (m.kind === 'passage' && m.cells.includes(n))
      return m.phase === 'open' ? Action.crossPassage : Action.revealPassage
  }
  return ''
}

export function resetCrossing(g: Game) {
  const r = g.motion
  r.scan = r.entry = r.crossing = r.patch = -1
  r.noisy = r.spotted = false
  r.vx = r.vy = 0
}

function occupied(g: Game, z: number, n: number) {
  const q = pos(n)
  const overlaps = (p: Game['p']) =>
    Math.abs(q.x - p.x) < 0.76 && Math.abs(q.y - p.y) < 0.76
  const dog = g.neighborhood.dog
  return (
    (g.z === z && overlaps(g.p)) ||
    (g.peer?.z === z && overlaps(g.peer.p)) ||
    (dog?.z === z && overlaps(dog.p)) ||
    g.owners.some((o) => o.ez === z && overlaps(o.enemy))
  )
}

export function mechanicAction(g: Game, what: ActionId) {
  if (
    what !== Action.revealPassage &&
    what !== Action.crossPassage &&
    what !== Action.jump
  )
    return false
  const n = at(g.p)
  const m = here(g).find((m) => m.cells.includes(n))!
  const target = n === m.n ? last(m) : m.n
  resetCrossing(g)
  if (what === Action.revealPassage) {
    m.phase = 'open'
    m.t = 0
    award(g, 'royal')
  } else if (what === Action.crossPassage) {
    g.p = pos(target)
    g.grace = 0.9
    g.pulse = 0
  } else {
    if (
      occupied(g, g.z, target) ||
      blocked(g, g.z, target) ||
      g.floor.tiles[target]
    ) {
      g.message = 'Réception occupée !'
      g.flash = 1
      return true
    }
    g.motion.jump = 0.6
    g.motion.from = n
    g.motion.to = target
    g.moving = false
  }
  m.pulse = 0.6
  g.sound(m.kind)
  return true
}

export function moveJump(g: Game, dt: number) {
  const r = g.motion
  r.jump = Math.max(0, r.jump - dt)
  const a = pos(r.from),
    b = pos(r.to)
  // 100 ms of compression then half a second aloft. Only the marker
  // is reserved. The flight follows an entirely walkable straight lane.
  const fraction = Math.max(0, 1 - r.jump / 0.5)
  g.p.x = a.x + (b.x - a.x) * fraction
  g.p.y = a.y + (b.y - a.y) * fraction
  if (r.jump > 1e-9) return
  r.jump = 0
  g.p = b
  r.from = r.to = -1
  g.grace = 0.35
  award(g, 'jump')
  g.sound('land')
}

export function advanceMotion(g: Game, dt: number) {
  const r = g.motion
  r.sticky = Math.max(0, r.sticky - dt)
  r.bump = Math.max(0, r.bump - dt)
  r.immunity = Math.max(0, r.immunity - dt)
  r.jet = Math.max(0, r.jet - dt)
}

export function modifyMotion(
  g: Game,
  x: number,
  y: number,
  dt: number,
  preview: boolean,
) {
  const r = g.motion,
    cfg = settings(g)
  let speed = Math.min(r.sticky ? cfg.sticky / 100 : 1, r.bump ? 0.45 : 1)
  if (x || y) {
    const n = at(g.p)
    for (const m of here(g)) {
      if (!m.cells.includes(n)) continue
      if (m.kind === 'belt') {
        const along = x * Math.cos(m.angle) + y * Math.sin(m.angle)
        speed *= 1 + (0.38 * along) / Math.hypot(x, y)
      }
      if (m.kind === 'wet' && (r.vx || r.vy)) {
        const weight = (cfg.slide / 100) ** (dt * 60)
        x += (r.vx - x) * weight
        y += (r.vy - y) * weight
      }
    }
  }
  if (!preview) {
    r.vx = x
    r.vy = y
  }
  return { x: x * speed, y: y * speed }
}

function soundAt(g: Game, n: number, radius: number) {
  wakeDog(g, g.z, n, radius)
  const q = pos(n)
  for (const o of g.owners)
    if (o.ez === g.z && distance(o.enemy, q) <= radius) alert(o, n)
}

export const sensorBeam = 0.22
export function sensorRange(g: Game, m: Mechanism, angle: number) {
  return g.rayDistance(
    { ez: g.z, enemy: m.p },
    Math.cos(angle),
    Math.sin(angle),
    settings(g).range,
  )
}

function scan(g: Game, m: Mechanism) {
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
  m.pulse = 2.5
  g.sound('sensor')
  soundAt(g, at(g.p), settings(g).range + 2)
}

// Entry and exit are recorded only for actual movement. Teleports and
// floor changes clear the attempt and never count as a crossing.
function crossing(g: Game, m: Mechanism, before: number, n: number) {
  const r = g.motion
  if (m.kind === 'tunnel') {
    if (n === m.n || n === last(m)) {
      if (r.crossing === m.n && r.entry !== n && interior(m, before)) {
        award(g, 'fish')
        g.sound('tunnel')
      }
      r.crossing = m.n
      r.entry = n
    } else if (!interior(m, n)) r.crossing = -1
    return
  }
  if (n === m.n) {
    if (before !== n) {
      r.entry = before
      r.crossing = n
      r.noisy = false
    }
    if (m.kind === 'creak' && !r.noisy && !g.quiet && g.silence <= 0) {
      r.noisy = true
      m.pulse = 0.6
      g.sound('creak')
      soundAt(g, n, settings(g).range + 2)
    }
  } else if (before === m.n && r.crossing === m.n) {
    if (r.entry !== n) {
      if (m.kind === 'creak' && !r.noisy) award(g, 'quietFloor')
      if (m.kind === 'chocolate') r.chocolate = true
      if (m.kind === 'train' && m.trips && m.phase !== 'active') {
        const side = Math.abs(m.cells[1] - m.cells[0]) === W ? 1 : W
        if (Math.abs(n - r.entry) === 2 * side) award(g, 'train')
      }
    }
    r.crossing = -1
  }
}

export function contact(g: Game, before: Game['p']) {
  const old = at(before),
    n = at(g.p),
    r = g.motion
  const entered = r.patch !== n
  r.patch = n
  for (const m of here(g)) {
    if (m.kind === 'sensor') scan(g, m)
    if (
      g.moving &&
      (m.kind === 'creak' ||
        m.kind === 'tunnel' ||
        m.kind === 'train' ||
        m.kind === 'chocolate')
    )
      crossing(g, m, old, n)
    if (m.n !== n) continue
    switch (m.kind) {
      case 'armor':
        if (m.phase !== 'idle') break
        m.phase = 'active'
        m.t = 0
        m.pulse = 0.6
        g.sound(m.kind)
        soundAt(g, n, settings(g).range + 3)
        award(g, 'armor')
        break
      case 'flour':
        if (entered) {
          r.flour = settings(g).steps
          g.sound(m.kind)
        }
        break
      case 'chocolate':
        if (entered && !r.sticky) {
          r.sticky = 0.9
          g.sound(m.kind)
        }
        break
      case 'jet':
        if (m.phase === 'active' && !r.jet) {
          r.jet = 1.2
          const d = settings(g).jet / 100
          g.displace(d * Math.cos(m.angle), d * Math.sin(m.angle))
          m.pulse = 0.45
        }
        break
      case 'belt':
      case 'wet':
        if (n !== old) g.sound(m.kind)
        break
    }
  }
}

function mobile(m: Mechanism, z: number, players: Game[], dt: number) {
  const g = players[0],
    a = pos(m.n),
    b = pos(last(m))
  const travel = ((m.kind === 'car' ? 2.6 : 1.25) * settings(g).speed) / 100
  m.t += dt
  if (m.t >= 3) {
    m.t %= 3
    if (!m.pulse && players.some((p) => p.z === z && distance(p.p, m.p) < 2.5))
      g.sound(m.kind)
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
      p.sound(m.kind)
    }
    if (!p.motion.immunity) {
      p.motion.bump = 0.18
      p.motion.immunity = 1.5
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
  return d === 1 ? 0 : d === -1 ? Math.PI : d === W ? Math.PI / 2 : -Math.PI / 2
}

// On each shuttle trip the leading end changes. All three units move on
// the same segment and the signal remains red until the tail has cleared.
export function trainCars(m: Mechanism) {
  const center = pos(m.n),
    radius = (m.cells.length - 1) / 2
  const spacing = Math.min(0.55, radius / 4.5)
  const along = m.phase === 'active' ? Math.min(1, m.t / 1.6) : 0
  const angle = direction(m) + ((m.trips ?? 0) % 2) * Math.PI
  return [0, 1, 2].map((i) => {
    const offset = -radius + (2 - i) * spacing + (radius - spacing) * 2 * along
    return {
      x: center.x + Math.cos(angle) * offset,
      y: center.y + Math.sin(angle) * offset,
    }
  })
}

function cycle(g: Game, m: Mechanism, z: number) {
  const jet = m.kind === 'jet',
    train = m.kind === 'train'
  const active = jet ? 0.55 : train ? 1.6 : settings(g).cycle * 0.32
  const idle = settings(g).cycle - active - 1.3
  while (true) {
    const length =
      m.phase === 'idle'
        ? idle
        : m.phase === 'warning'
          ? 0.9
          : m.phase === 'active'
            ? active
            : 0.4
    if (m.t + 1e-9 < length) return
    if (
      m.phase === 'warning' &&
      !jet &&
      (train ? occupied(g, z, m.n) : m.cells.some((n) => occupied(g, z, n)))
    ) {
      m.t = length
      return
    }
    m.t = Math.max(0, m.t - length)
    if (m.phase === 'idle') {
      m.phase = 'warning'
      if (g.z === z) g.sound(m.kind)
      else if (g.peer?.z === z) g.peer.sound(m.kind)
    } else if (m.phase === 'warning') m.phase = 'active'
    else if (m.phase === 'active') {
      m.phase = 'recovery'
      if (train) m.trips = (m.trips ?? 0) + 1
    } else m.phase = 'idle'
  }
}

export function advanceMechanisms(players: Game[], dt: number) {
  const g = players[0]
  for (let z = 0; z < g.mechanisms.length; z++) {
    for (const m of g.mechanisms[z]) {
      if (m.pulse) m.pulse = Math.max(0, m.pulse - dt)
      switch (m.kind) {
        case 'car':
        case 'vacuum':
          mobile(m, z, players, dt)
          break
        case 'sensor':
          m.t += dt
          m.angle =
            (2 * Math.PI * (m.t % settings(g).cycle)) / settings(g).cycle
          break
        case 'armor':
        case 'passage':
          if (m.phase === 'active' || m.phase === 'open') m.t += dt
          if (m.kind === 'armor' && m.t >= 0.55) m.phase = 'fallen'
          break
        case 'gate':
        case 'bridge':
        case 'train':
        case 'jet':
          m.t += dt
          cycle(g, m, z)
          break
      }
    }
  }
}
