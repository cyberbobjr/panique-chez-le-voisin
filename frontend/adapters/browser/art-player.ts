import { powers } from '../../../shared/domain/catalog.generated.ts'
import { MessageId } from '../../../shared/domain/feedback.ts'
import { activePower } from '../../../shared/domain/supplies.ts'
import { sheltered } from '../../../shared/domain/device-geometry'
import type { Partner } from '../../../shared/domain/duo'
import type { Game } from '../../../shared/domain/game'
import { props } from './catalog.generated.ts'
import { S } from './brush'
import { animalArt, tails } from './portraits'
import { t as translate } from './i18n'
import type { Paint } from './paint'

export function drawPulse(p: Paint, g: Game, px: number, py: number) {
  if (g.pulse > 0 && !g.hidden) {
    const scale = (26 + (0.3 - g.pulse) * 90) / 53
    p.stamp(g.heard ? '#ff7b32' : '#fff4c4', px, py, scale, scale, g.pulse / 0.3)
  }
}

export function drawMagnet(p: Paint, g: Game, px: number, py: number) {
  if (g.magnet > 0) {
    const effect = activePower(g.powerSources, 'magnet').effect
    if ('range' in effect) {
      const scale = effect.range / powers.magnet.effect.range
      p.stamp('magnet', px, py, scale, scale)
    }
  }
}

export function drawPlayer(p: Paint, g: Game, px: number, py: number, t: number) {
  const { stamp } = p
  const under = sheltered(g)
  const alpha = bodyAlpha(g, under),
    sy = bodyScale(p, g, under, px, py),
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
  if (g.motion.sticky && !g.hidden) stickyPaws(p, px, py, t)
}

export function drawPartner(
  p: Paint,
  g: Game,
  partner: Partner,
  seat: number,
  captured: boolean,
  px: number,
  py: number,
  t: number,
) {
  const { stamp, bake, text } = p
  const marker = (n: number, x: number, y: number, held: boolean) => {
    const label = markerLabel(n, held, partner.respawn)
    bake(label, 78, 34, () => text(label, 0, 0, 24))
    stamp(label, x, y < 40 ? y + 32 : y - 30)
  }
  if (partner.z === g.z) {
    const x = partner.p.x * S,
      y = partner.p.y * S
    const size = partner.sheltered ? 0.76 : jumpScale(p, partner.jump ?? 0, x, y)
    stamp(
      'face' + (partner.animal ?? 0) + ':' + partner.costume,
      x,
      y,
      size,
      size,
      partner.hidden || partner.sheltered ? 0.5 : 1,
    )
    if (partner.sticky && !partner.hidden) stickyPaws(p, x, y, t)
    if (partner.boxed) stamp(props[g.items.box.id].sprite, x, y, 1.58, 1.58)
    marker(1 - seat, x, y, partner.captured)
  }
  marker(seat, px, py, captured)
}

export function drawLabel(p: Paint, g: Game, px: number, py: number) {
  if (g.hidden || g.flash > 0) {
    const label = messageLabel(g)
    p.bake(label, 256, 40, () =>
      p.text(label, 0, 0, Math.min(23, Math.floor(365 / label.length))),
    )
    p.stamp(
      label,
      Math.min(960, Math.max(120, px)),
      py < 75 ? py + 42 : py - 46 + Math.max(0, g.flash) * 12,
    )
  }
}

function bodyAlpha(g: Game, under: boolean) {
  if (g.hidden || g.ghost > 0) return 0.55
  return under ? 0.68 : 1
}

function bodyScale(p: Paint, g: Game, under: boolean, px: number, py: number) {
  if (g.hidden) return 0.62
  if (under) return 0.76
  return jumpScale(p, g.motion.jump, px, py)
}

// Partner marker: SOS or an hourglass while the partner waits to respawn, else the floor number.
function markerLabel(n: number, held: boolean, respawn: unknown) {
  if (!held) return n === 0 ? '①' : '②'
  return respawn === undefined ? 'SOS' : '⏳'
}

function messageLabel(g: Game) {
  if (g.hidden) return translate(`object.${g.items.hide.id}`)
  if (g.message === MessageId.floor) return translate('floor.title') + ' ' + g.z
  return translate(g.message)
}

function jumpScale(p: Paint, jump: number, x: number, y: number) {
  if (!jump) return 1
  p.stamp('shadow', x, y + 9, 1.5, 1.3)
  if (p.reduce.matches) return 1
  if (jump > 0.5) return 1 - 0.18 * Math.sin((jump - 0.5) * Math.PI * 10)
  if (jump < 0.09) p.stamp('confetti', x, y, 1.9, 1.9)
  return 1 + 0.32 * Math.sin(jump * 2 * Math.PI)
}

function stickyPaws(p: Paint, x: number, y: number, t: number) {
  const step = Math.round(Math.sin(t * 15) * 3)
  p.stamp('stickyPaw', x - 12, y + 17 + step)
  p.stamp('stickyPaw', x + 12, y + 17 - step)
}
