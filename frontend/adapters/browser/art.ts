import { MessageId } from '../../domain/feedback.ts'
import { powers } from '../../domain/catalog.generated.ts'
import { activePower } from '../../domain/supplies.ts'
import {
  residents,
  devices,
  events,
  props,
  traps,
} from './catalog.generated.ts'
import { S, brush } from './brush'
import { prepare, fillColors, lineColors } from './atlas'
import { playerPortrait, tails, animalArt } from './portraits'
import { houseArt } from './house-art'
import { paintRoom } from './decor'
export { preview, portrait } from './portraits'
import type { Partner } from '../../domain/duo'
import { t as translate } from './i18n'
import { createBoard, type Region, type Point } from './board'
import { Game, W, H, pos } from '../../domain/game'
import { ownerTiming, attribute } from '../../domain/neighbors'
import { asleep, behavior } from '../../domain/behavior'
import { eventBanner } from './event-banner'
import {
  sensorRange,
  sensorBeam,
  trainCars,
  sheltered,
} from '../../domain/mechanics'
import type { Mechanism } from '../../domain/placement'
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const banner = eventBanner()

function layer(w = W * S, h = H * S) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas
}
const surface = layer(),
  background = layer(),
  atlas = layer(1024, 2048)
const c = surface.getContext('2d')!
const { text } = brush(atlas.getContext('2d')!)
let gpu: ReturnType<typeof createBoard> | undefined
export function renderMode() {
  return gpu?.mode ?? 'Canvas 2D'
}
export function mount(root: HTMLElement) {
  function fallback() {
    gpu = undefined
    root.replaceChildren(surface)
  }
  resetSprites()
  try {
    gpu = createBoard(root, background, atlas, fallback)
  } catch (error) {
    console.warn('WebGL indisponible', error)
    fallback()
  }
}

const frames = new Map<string, Region>()
let left = 2,
  top = 2,
  row = 0,
  dirty = false
function bake(key: string, w: number, h: number, paint: () => void) {
  if (frames.has(key)) return
  if (left + w + 2 > atlas.width) {
    left = 2
    top += row + 4
    row = 0
  }
  if (top + h > atlas.height) throw Error('Atlas plein')
  const c = atlas.getContext('2d')!
  c.save()
  c.translate(left + w / 2, top + h / 2)
  paint()
  c.restore()
  frames.set(key, { x: left, y: top, w, h })
  row = Math.max(row, h)
  left += w + 4
  dirty = true
}
function stamp(
  key: string,
  x: number,
  y: number,
  sx = 1,
  sy = 1,
  alpha = 1,
  angle = 0,
) {
  const r = frames.get(key)!
  if (gpu) {
    gpu.stamp(r, x, y, r.w * sx, r.h * sy, alpha, angle)
    return
  }
  c.save()
  c.translate(x, y)
  if (angle) c.rotate(angle)
  c.scale(sx, sy)
  c.globalAlpha = alpha
  c.drawImage(atlas, r.x, r.y, r.w, r.h, -r.w / 2, -r.h / 2, r.w, r.h)
  c.restore()
}
export function resetSprites() {
  // Reclaim localized label slots when switching languages.
  frames.clear()
  atlas.getContext('2d')!.clearRect(0, 0, atlas.width, atlas.height)
  left = top = 2
  row = 0
  prepare(atlas.getContext('2d')!, bake)
}
const rays: Point[] = Array.from({ length: 113 }, () => ({ x: 0, y: 0 }))
function beam(g: Game, o: Game['owners'][number]) {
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
  const index = o.hunt > 0 ? 0 : o.second ? 1 : 2
  const fill = fillColors[index + (g.night && index ? 2 : 0)],
    line = lineColors[index]
  cone(fill, line)
}
function cone(fill: string, line: string) {
  if (gpu) {
    gpu.cone(rays, frames.get(fill)!, frames.get(line)!)
    return
  }
  c.beginPath()
  c.moveTo(rays[0].x, rays[0].y)
  for (const point of rays) c.lineTo(point.x, point.y)
  c.closePath()
  c.fillStyle = fill
  c.fill()
  c.strokeStyle = line
  c.lineWidth = 2
  c.stroke()
}

function drawTricks(g: Game) {
  const f = g.floor.fun
  function put(n: number, sprite: string, scale = 1) {
    if (n < 0) return
    const p = pos(n)
    stamp(sprite, p.x * S, p.y * S, scale, scale)
  }
  if (g.floor.tvSpots.length) {
    put(f.tv, 'remote')
    if (f.screen) {
      const p = pos(g.floor.tiles.indexOf(14))
      stamp(
        'screen',
        (p.x + 0.5) * S,
        p.y * S,
        1,
        0.85 + 0.15 * Math.sin((reduce.matches ? 0 : g.elapsed) * 11),
      )
    }
  } else put(f.tv, f.screen ? 'tvOn' : 'tv')
  put(
    f.alarm,
    props[g.items.alarm.id].sprite,
    f.ring ? 1 + 0.14 * Math.sin((reduce.matches ? 0 : g.elapsed) * 23) : 1,
  )
  put(f.toy, props[g.items.toy.id].sprite)
  put(f.soap, traps[g.items.soap.id].sprite)
  put(f.box, props[g.items.box.id].sprite)
  for (const n of [f.door, f.mate]) put(n, f.closed ? 'shut' : 'open')
  put(f.decoy, props[g.items.toy.id].sprite, 1.22)
  put(f.puddle, 'puddle')
  if (!g.z) put(g.neighborhood.treat, 'biscuit')
  put(f.gold, 'gold')
  if (f.gold >= 0) {
    const p = pos(f.gold)
    stamp(
      'sparkle',
      p.x * S + 13,
      p.y * S - 16 + 4 * Math.sin((reduce.matches ? 0 : g.elapsed) * 5),
    )
  }
}

type Owner = Game['owners'][number]
function traces(g: Game) {
  const { tracks, scents } = g.neighborhood
  for (const p of tracks)
    if (p.z === g.z)
      stamp(
        p.flour ? 'whitePaw' : 'footprint',
        p.x * S,
        p.y * S + 5,
        1,
        1,
        Math.sqrt(p.left / p.life),
      )
  for (const p of scents)
    if (p.z === g.z)
      stamp(
        'scent',
        p.x * S + 8,
        p.y * S -
          10 +
          Math.sin((reduce.matches ? 0 : g.elapsed) * 6 + p.id) * 2,
        1,
        1,
        Math.sqrt(p.left / p.life),
      )
}

function drawOwner(g: Game, o: Owner) {
  const t = reduce.matches ? 0 : g.elapsed
  const { phase } = o.special
  const x = Math.round(o.enemy.x * S),
    y = Math.round(o.enemy.y * S)
  const sleeping = phase === 'sleep'
  const speed =
    phase === 'sprint' ? 12 : sleeping || phase === 'recover' ? 2 : 5
  const step = sleeping || o.slip > 0 ? 0 : Math.floor(t * speed) % 2
  const action =
    sleeping ||
    phase === 'track' ||
    phase === 'recover' ||
    phase === 'inspect' ||
    phase === 'repair' ||
    (residents[o.kind].style === 'grandma' && t % 4 < 0.6)
  const key =
    residents[o.kind].style === 'classic'
      ? o.second
        ? 'second'
        : 'first'
      : residents[o.kind].style + step + Number(action)
  const scale = residents[o.kind].style === 'classic' ? 1 : 0.84
  if (phase === 'sprint') {
    const offset = 32 + 5 * step
    stamp(
      'rush',
      x - Math.cos(o.angle) * offset,
      y - Math.sin(o.angle) * offset,
    )
  }
  const bob = phase === 'wake' ? -5 : Math.round(Math.sin(t * speed * 2) * 2)
  stamp(key, x, y + bob, scale, scale)
  if (g.night && o.slip <= 0 && !asleep(o))
    stamp('lamp', x + Math.cos(o.angle) * 23, y + Math.sin(o.angle) * 23)
}

function countdown(x: number, y: number, ratio: number) {
  const width = Math.min(1, Math.max(0, ratio))
  stamp('countdown', x, y)
  stamp('remaining', x - 20 * (1 - width), y, width)
}

function bubble(key: string, x: number, y: number) {
  stamp('bubble', x, y)
  const size = key === 'footprint' ? 1.5 : 0.9
  stamp(key, x, y, size, size)
}

// Draw warnings last so a hidden player's label cannot cover the inspected spot.
function signalOwner(g: Game, o: Owner) {
  const { phase, left, focus } = o.special
  const t = reduce.matches ? 0 : g.elapsed,
    x = o.enemy.x * S,
    y = o.enemy.y * S
  const top = Math.max(19, y - 47 + 2 * Math.sin(t * 9))
  if (o.slip > 0) {
    stamp('✦ ✦', x, top)
    return
  }
  if (phase === 'inspect' || phase === 'repair') {
    const p = pos(focus)
    const tx = p.x * S,
      ty = p.y * S
    stamp('target', tx, ty)
    stamp(phase, tx, ty)
    const seconds = ownerTiming(
      g.rules,
      o.kind,
      phase === 'inspect' ? 'inspection' : 'repair',
    )
    countdown(tx, ty + 21, left / seconds)
    return
  }
  if (phase === 'sleep' || phase === 'wake') {
    bubble(phase, x, top)
    return
  }
  const alert = o.hunt > 0 || o.notice > 0 || o.heard > 0
  const special = phase === 'track' || phase === 'ready' || phase === 'recover'
  if (special) {
    bubble(phase === 'track' ? 'footprint' : phase, x + (alert ? 11 : 0), top)
    if (phase === 'ready')
      countdown(x, top + 16, left / attribute(o.kind, 'ready'))
  }
  if (alert)
    stamp(
      o.hunt > 0 ? '!' : '?',
      x - (special ? 25 : 0),
      special ? top : top + 8,
    )
}

function drawDog(g: Game, layer: 'body' | 'signal') {
  const dog = g.neighborhood.dog
  if (!dog || dog.z !== g.z) return
  const { p, phase, left } = dog
  const x = Math.round(p.x * S),
    y = Math.round(p.y * S)
  const step = reduce.matches
    ? 0
    : Math.floor(g.elapsed * (phase === 'sleep' ? 1.6 : 6)) % 2
  if (layer === 'body') {
    if (phase === 'sleep') {
      stamp('nap' + step, x, y, 0.75, 0.75)
      return
    }
    const sniff = phase === 'sniff' || phase === 'eat'
    const rise =
      phase === 'wake' && !reduce.matches
        ? Math.sin((Math.PI * left) / behavior.wake)
        : 0
    stamp(
      'dog' + step + Number(sniff),
      x,
      y - step * 2 - 7 * rise,
      0.75,
      0.75 + 0.12 * rise,
    )
  } else if (phase === 'sleep' || phase === 'wake') {
    bubble(phase, x, Math.max(19, y - 40 - 4 * step))
  } else if (phase === 'eat') {
    bubble('treat', x, y - 43)
    countdown(x, y + 24, left / behavior.eat)
  } else if (phase === 'sniff') {
    stamp('scent', x + 17, y + 9 - step * 4)
  } else if (phase === 'bark') {
    const progress = 1 - left / behavior.bark
    const scale = 0.5 + ((progress * 2) % 1)
    stamp('#ff7b32', x, y, scale, scale, 1 - 0.6 * progress)
    bubble('bark', x, Math.max(19, y - 42 - 4 * step))
  }
}

function scanBeam(g: Game, m: Mechanism) {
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
  cone('#f4498c7d', '#ffdbec')
}

function crossing(m: Mechanism, x: number, y: number) {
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
      i === 0 ? 'train' : i === 1 ? 'wagon' : 'caboose',
      cars[i].x * S,
      cars[i].y * S,
      width,
      0.74,
      1,
      angle,
    )
  }
}

function mechanisms(g: Game, t: number) {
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
            active ? 'closedGate' : warning ? 'warningGate' + frame : kind,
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
    if (kind === 'train') crossing(m, x, y)
    else if (kind === 'sensor') {
      scanBeam(g, m)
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

function eventItems(g: Game, t: number) {
  const { kind, phase, items, left, duration } = g.calendar
  if (phase !== 'active') return
  for (const item of items) {
    if (item.z !== g.z || (item.taken && !item.pop)) continue
    const x = ((item.n % W) + 0.5) * S,
      y = (Math.floor(item.n / W) + 0.5) * S
    if (item.taken) {
      const scale = reduce.matches ? 1.8 : 2.4 - item.pop * 2
      stamp('confetti', x, y, scale, scale, Math.min(1, item.pop * 4))
    } else {
      const scale = reduce.matches
        ? 1
        : Math.min(1, 0.45 + left * 2, 0.45 + (duration - left) * 2)
      const bob = reduce.matches ? 0 : Math.round(3 * Math.sin(t * 4 + item.n))
      stamp(events[kind].style, x, y + bob, scale, scale)
    }
  }
}

function jumpScale(jump: number, x: number, y: number) {
  if (!jump) return 1
  stamp('shadow', x, y + 9, 1.5, 1.3)
  if (reduce.matches) return 1
  if (jump > 0.5) return 1 - 0.18 * Math.sin((jump - 0.5) * Math.PI * 10)
  if (jump < 0.09) stamp('confetti', x, y, 1.9, 1.9)
  return 1 + 0.32 * Math.sin(jump * 2 * Math.PI)
}

function stickyPaws(x: number, y: number, t: number) {
  const step = Math.round(Math.sin(t * 15) * 3)
  stamp('stickyPaw', x - 12, y + 17 + step)
  stamp('stickyPaw', x + 12, y + 17 - step)
}

let cached: Game['floor'] | undefined
let version = ''
export function draw(g: Game, partner?: Partner, seat = 0, captured = false) {
  const f = g.floor
  const next = [
    g.theme,
    f.key,
    f.banana,
    f.unlocked,
    f.webs.size,
    ...f.peels,
  ].join(',')
  const changed = cached !== f || version !== next
  if (changed) {
    paintRoom(background.getContext('2d')!, g)
    cached = f
    version = next
  }
  playerPortrait(g)
  const t = reduce.matches ? 0 : g.elapsed
  banner(g.calendar)
  if (!gpu) c.drawImage(background, 0, 0)
  for (let col = 1; col < W - 1; col += 5) {
    const bob = reduce.matches ? 0 : Math.round(2 * Math.sin(t * 3 + col))
    stamp(houseArt(g.theme).emblem, (col + 0.5) * S, 19 + bob, 0.8, 0.8)
    if (col !== 11)
      stamp(
        houseArt(g.theme).emblem,
        (col + 0.5) * S,
        H * S - 20 - bob,
        0.8,
        0.8,
      )
  }
  mechanisms(g, t)
  eventItems(g, t)
  for (const [n, item] of f.items) {
    const x = ((n % W) + 0.5) * S,
      y =
        (Math.floor(n / W) + 0.5) * S +
        (reduce.matches ? 0 : 2 * Math.sin(t * 4 + n))
    if (item === 'coin') {
      stamp(
        item,
        x,
        y,
        reduce.matches ? 1 : 0.87 + 0.13 * Math.cos((t + n) * 3),
      )
      if (!reduce.matches && Math.sin((t + n) * 3) > 0.32)
        stamp('sparkle', x + 10, y - 11)
    } else stamp(item, x, y)
  }
  drawTricks(g)
  const focus = g.focus,
    px = Math.round(focus.x * S),
    py = Math.round(focus.y * S)
  if (g.night) stamp('shade', px, py, 5, 5)
  if (
    g.calendar.phase === 'active' &&
    events[g.calendar.kind].style === 'blackout'
  ) {
    const { left, duration } = g.calendar
    stamp('outage', px, py, 10, 10, Math.min(1, left, duration - left))
  }
  for (const o of g.owners)
    if (o.ez === g.z && o.slip <= 0 && !asleep(o)) beam(g, o)
  traces(g)
  drawDog(g, 'body')
  for (const o of g.owners) if (o.ez === g.z) drawOwner(g, o)
  if (g.pulse > 0 && !g.hidden) {
    const scale = (26 + (0.3 - g.pulse) * 90) / 53
    stamp(g.heard ? '#ff7b32' : '#fff4c4', px, py, scale, scale, g.pulse / 0.3)
  }
  if (g.magnet > 0) {
    const effect = activePower(g.powerSources, 'magnet').effect
    if ('range' in effect) {
      const scale = effect.range / powers.magnet.effect.range
      stamp('magnet', px, py, scale, scale)
    }
  }
  const under = sheltered(g)
  const alpha = g.hidden || g.ghost > 0 ? 0.55 : under ? 0.68 : 1,
    sy = g.hidden ? 0.62 : under ? 0.76 : jumpScale(g.motion.jump, px, py),
    sx = sy * g.facing
  stamp(g.chased ? '#d93535' : '#197b9e', px, py, sx, sy, alpha)
  const wag = Math.round(Math.sin(t * 6) * 4)
  const tail = tails[animalArt[g.animal].style]
  stamp(
    animalArt[g.animal].style < 4 ? tail + wag : tail,
    px,
    py,
    sx,
    sy,
    alpha,
  )
  stamp(
    'face' + g.animal + ':' + g.costume,
    px,
    py + (g.moving ? Math.round(Math.sin(t * 17) * 3) : 0),
    sx,
    sy,
    alpha,
  )
  if (g.kit.box) stamp(props[g.items.box.id].sprite, px, py, 1.58, 1.58)
  else if (
    !g.hidden &&
    (g.chased || g.heard || g.owners.some((o) => o.ez === g.z && o.notice > 0))
  )
    stamp(
      g.chased ? 'worried' : 'surprised',
      px,
      py + (g.moving ? Math.round(Math.sin(t * 17) * 3) : 0),
      sx,
      sy,
      alpha,
    )
  if (g.motion.sticky && !g.hidden) stickyPaws(px, py, t)
  if (partner) {
    const marker = (n: number, x: number, y: number, held: boolean) => {
      const label = held
        ? partner.respawn === undefined
          ? 'SOS'
          : '⏳'
        : n === 0
          ? '①'
          : '②'
      bake(label, 78, 34, () => text(label, 0, 0, 24))
      stamp(label, x, y < 40 ? y + 32 : y - 30)
    }
    if (partner.z === g.z) {
      const x = partner.p.x * S,
        y = partner.p.y * S
      const size = partner.sheltered ? 0.76 : jumpScale(partner.jump ?? 0, x, y)
      stamp(
        'face' + (partner.animal ?? 0) + ':' + partner.costume,
        x,
        y,
        size,
        size,
        partner.hidden || partner.sheltered ? 0.5 : 1,
      )
      if (partner.sticky && !partner.hidden) stickyPaws(x, y, t)
      if (partner.boxed) stamp(props[g.items.box.id].sprite, x, y, 1.58, 1.58)
      marker(1 - seat, x, y, partner.captured)
    }
    marker(seat, px, py, captured)
  }
  if (g.hidden || g.flash > 0) {
    const label = g.hidden
      ? translate(`object.${g.items.hide.id}`)
      : g.message === MessageId.floor
        ? translate('floor.title') + ' ' + g.z
        : translate(g.message)
    bake(label, 256, 40, () =>
      text(label, 0, 0, Math.min(23, Math.floor(365 / label.length))),
    )
    stamp(
      label,
      Math.min(960, Math.max(120, px)),
      py < 75 ? py + 42 : py - 46 + Math.max(0, g.flash) * 12,
    )
  }
  drawDog(g, 'signal')
  for (const o of g.owners) if (o.ez === g.z) signalOwner(g, o)
  gpu?.present(changed, dirty)
  dirty = false
}
