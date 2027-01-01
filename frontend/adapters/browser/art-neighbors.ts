import { pos } from '../../../shared/domain/game'
import type { Game } from '../../../shared/domain/game'
import { ownerTiming, attribute } from '../../../shared/domain/neighbors'
import { asleep } from '../../../shared/domain/behavior'
import { behavior } from '../../../shared/domain/neighborhood'
import { S } from './brush'
import { residents } from './catalog.generated.ts'
import type { Paint } from './paint'

type Owner = Game['owners'][number]

function countdown(p: Paint, x: number, y: number, ratio: number) {
  const width = Math.min(1, Math.max(0, ratio))
  p.stamp('countdown', x, y)
  p.stamp('remaining', x - 20 * (1 - width), y, width)
}

function bubble(p: Paint, key: string, x: number, y: number) {
  p.stamp('bubble', x, y)
  const size = key === 'footprint' ? 1.5 : 0.9
  p.stamp(key, x, y, size, size)
}

export function drawTraces(p: Paint, g: Game) {
  const { stamp, reduce } = p
  const { tracks, scents } = g.neighborhood
  for (const q of tracks)
    if (q.z === g.z)
      stamp(
        q.flour ? 'whitePaw' : 'footprint',
        q.x * S,
        q.y * S + 5,
        1,
        1,
        Math.sqrt(q.left / q.life),
      )
  for (const q of scents)
    if (q.z === g.z)
      stamp(
        'scent',
        q.x * S + 8,
        q.y * S -
          10 +
          Math.sin((reduce.matches ? 0 : g.elapsed) * 6 + q.id) * 2,
        1,
        1,
        Math.sqrt(q.left / q.life),
      )
}

function residentSpeed(phase: string, sleeping: boolean) {
  if (phase === 'sprint') return 12
  if (sleeping || phase === 'recover') return 2
  return 5
}

function residentKey(
  style: string,
  second: boolean,
  step: number,
  action: boolean,
) {
  if (style === 'classic') return second ? 'second' : 'first'
  return style + step + Number(action)
}

function breathRate(phase: string) {
  return phase === 'sleep' ? 1.6 : 6
}

function drawOwner(p: Paint, g: Game, o: Owner) {
  const { stamp, reduce } = p
  const t = reduce.matches ? 0 : g.elapsed
  const { phase } = o.special
  const x = Math.round(o.enemy.x * S),
    y = Math.round(o.enemy.y * S)
  const sleeping = phase === 'sleep'
  const speed = residentSpeed(phase, sleeping)
  const step = sleeping || o.slip > 0 ? 0 : Math.floor(t * speed) % 2
  const action =
    sleeping ||
    phase === 'track' ||
    phase === 'recover' ||
    phase === 'inspect' ||
    phase === 'repair' ||
    (residents[o.kind].style === 'grandma' && t % 4 < 0.6)
  const key = residentKey(residents[o.kind].style, o.second, step, action)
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

export function drawOwners(p: Paint, g: Game) {
  for (const o of g.owners) if (o.ez === g.z) drawOwner(p, g, o)
}

// Draw warnings last so a hidden player's label cannot cover the inspected spot.
export function drawOwnerSignals(p: Paint, g: Game) {
  for (const o of g.owners) if (o.ez === g.z) signalOwner(p, g, o)
}

function signalOwner(p: Paint, g: Game, o: Owner) {
  const { stamp, reduce } = p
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
    const at = pos(focus)
    const tx = at.x * S,
      ty = at.y * S
    stamp('target', tx, ty)
    stamp(phase, tx, ty)
    const seconds = ownerTiming(
      g.rules,
      o.kind,
      phase === 'inspect' ? 'inspection' : 'repair',
    )
    countdown(p, tx, ty + 21, left / seconds)
    return
  }
  if (phase === 'sleep' || phase === 'wake') {
    bubble(p, phase, x, top)
    return
  }
  const alert = o.hunt > 0 || o.notice > 0 || o.heard > 0
  const special = phase === 'track' || phase === 'ready' || phase === 'recover'
  if (special) {
    bubble(p, phase === 'track' ? 'footprint' : phase, x + (alert ? 11 : 0), top)
    if (phase === 'ready')
      countdown(p, x, top + 16, left / attribute(o.kind, 'ready'))
  }
  if (alert)
    stamp(
      o.hunt > 0 ? '!' : '?',
      x - (special ? 25 : 0),
      special ? top : top + 8,
    )
}

export function drawDog(p: Paint, g: Game, layer: 'body' | 'signal') {
  const { stamp, reduce } = p
  const dog = g.neighborhood.dog
  if (!dog || dog.z !== g.z) return
  const { p: at, phase, left } = dog
  const x = Math.round(at.x * S),
    y = Math.round(at.y * S)
  const step = reduce.matches
    ? 0
    : Math.floor(g.elapsed * breathRate(phase)) % 2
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
    bubble(p, phase, x, Math.max(19, y - 40 - 4 * step))
  } else if (phase === 'eat') {
    bubble(p, 'treat', x, y - 43)
    countdown(p, x, y + 24, left / behavior.eat)
  } else if (phase === 'sniff') {
    stamp('scent', x + 17, y + 9 - step * 4)
  } else if (phase === 'bark') {
    const progress = 1 - left / behavior.bark
    const scale = 0.5 + ((progress * 2) % 1)
    stamp('#ff7b32', x, y, scale, scale, 1 - 0.6 * progress)
    bubble(p, 'bark', x, Math.max(19, y - 42 - 4 * step))
  }
}
