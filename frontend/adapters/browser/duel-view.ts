import type { DuoFrame } from '../../../shared/domain/duo'
import { duelSettings, type Rules } from '../../../shared/domain/rules'
import { preview } from './art'
import { t } from './i18n'

type View = NonNullable<DuoFrame['duel']>
const byId = (id: string) => document.getElementById(id)!
const sign = (seat: number) => (seat === 0 ? '①' : '②')
const change = (id: string, value: string) => {
  const node = byId(id)
  if (node.textContent !== value) node.textContent = value
}

export function objective(rules: Rules) {
  const { seconds, respawn, immunity } = duelSettings(rules)
  return [
    t('duel.goal', Math.floor(seconds / 60), seconds % 60).replace(
      ' min 0 s',
      ' min',
    ),
    t('duel.capture', respawn, immunity),
    t('duel.power'),
  ].join('\n')
}

export function setDuel(active: boolean) {
  byId('play').classList.toggle('dueling', active)
  byId('coins').hidden = active
  byId('duelScore').hidden = !active
  byId('duelState').hidden = true
}

function wait(d: View, i: number) {
  if (d.respawn[i] > 0) return t('duel.back', Math.ceil(d.respawn[i]))
  if (d.immunity[i] > 0) return t('duel.safe', Math.ceil(d.immunity[i]))
  return ''
}

export function duelHud(d: View, seat: number, total: number, floor: string) {
  const other = 1 - seat
  change('myScore', sign(seat) + ' ' + t('duel.you') + ' ' + d.scores[seat])
  change('theirScore', sign(other) + ' ' + d.scores[other])
  change(
    'duelLeft',
    t('duel.left') + ' · ' + (total - d.scores[0] - d.scores[1]),
  )
  change(
    'partner',
    [sign(other), floor, wait(d, other)].filter(Boolean).join(' · '),
  )
  const state = wait(d, seat)
  byId('duelState').hidden = !state
  byId('duelState').classList.toggle('safe', d.immunity[seat] > 0)
  change('duelState', state)
}

function duelTitleKey(winner: number | null, seat: number) {
  if (winner === null) return 'duel.draw'
  return winner === seat ? 'duel.win' : 'duel.loss'
}

function duelStatusKey(reason: string) {
  if (reason === 'coins') return 'duel.coins'
  if (reason === 'timeout') return 'result.timeout'
  return 'duel.forfeit'
}

export function showDuelResult(frame: DuoFrame, seat: number) {
  const d = frame.duel!
  const { winner, reason } = d.result!
  const report = byId('duoReport')
  report.hidden = false
  report.className = 'duelResult'
  report.replaceChildren()
  for (const i of [seat, 1 - seat]) {
    const player = i === seat ? frame.self : frame.partner
    const card = document.createElement('div')
    card.classList.toggle('winner', winner === i)
    const image = document.createElement('canvas')
    image.width = 72
    image.height = 64
    image.setAttribute('aria-hidden', 'true')
    preview(image, player.costume, player.animal)
    const count = document.createElement('strong')
    count.textContent = String(d.scores[i])
    card.append(
      image,
      sign(i) + ' ' + t(i === seat ? 'duel.you' : 'duel.rival'),
      count,
      t('score.coins'),
    )
    report.append(card)
  }
  const shop = document.createElement('small')
  shop.textContent = '+' + d.earned + ' 🪙 ' + t('score.inShop')
  report.append(shop)
  change(
    'duoTitle',
    t(duelTitleKey(winner, seat)),
  )
  change(
    'duoStatus',
    t(duelStatusKey(reason)),
  )
}
