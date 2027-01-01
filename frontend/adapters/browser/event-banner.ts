import { events } from './catalog.generated.ts'
import type { Calendar } from '../../../shared/domain/calendar'
import { mechanismBadge } from './house-art'
import { neighborSprite } from './neighbor-art'
import { t } from './i18n'

// Keep the banner outside the scrolling board and reserve its own row, even
// in landscape with side controls. Only announce phase transitions to readers.
// Banner state: soon during the warning, end in the last three seconds, else active.
function bannerState(phase: string, left: number) {
  if (phase === 'warning') return 'soon'
  return left <= 3 ? 'end' : 'active'
}

export function eventBanner() {
  const banner = document.getElementById('event')
  if (!banner) return () => {}
  const icon = document.createElement('canvas')
  icon.width = icon.height = 72
  icon.setAttribute('aria-hidden', 'true')
  const words = document.createElement('span')
  const title = document.createElement('strong')
  const detail = document.createElement('span')
  const counter = document.createElement('b')
  counter.setAttribute('role', 'timer')
  counter.setAttribute('aria-live', 'off')
  words.append(title, detail)
  banner.replaceChildren(icon, words, counter)
  let last = '',
    seconds = 0
  return ({ kind, phase, left }: Calendar) => {
    banner.classList.toggle('scheduled', phase !== 'off')
    if (phase === 'off' || phase === 'calm') {
      if (!banner.hidden) banner.hidden = true
      return
    }
    if (banner.hidden) banner.hidden = false
    const state = bannerState(phase, left)
    const name = t(`ev.${kind}`)
    if (last !== state + name) {
      last = state + name
      banner.dataset.state = state
      title.textContent = name
      detail.textContent = t(
        state === 'active' ? `ev.tip.${kind}` : `ev.${state}`,
      )
      if (events[kind].style === 'dog') {
        const c = icon.getContext('2d')!
        c.clearRect(0, 0, 72, 72)
        c.save()
        c.translate(36, 36)
        neighborSprite(c, 'dog', 0, false)
        c.restore()
      } else mechanismBadge(icon, events[kind].style)
    }
    const next = Math.ceil(left)
    if (seconds !== next) {
      seconds = next
      counter.textContent = seconds + ' s'
    }
  }
}
