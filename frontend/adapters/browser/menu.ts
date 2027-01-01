import { modeFor } from '../../../shared/domain/rules.ts'
import { GameMode, traitsOf } from '../../../shared/domain/modes.ts'
import { themeChoices, type Profile } from '../../../shared/domain/profile'
import type { Session } from '../../application/session.ts'
import { t } from './i18n'
import { $ } from './dom'

export type MenuPorts = {
  session: Session
  profile: Profile
  touch: boolean
  saveProfile: () => void
  // Whether the records shown are the night ones: the menu follows the preference, a game its own night.
  night: () => boolean
}

function durationText(duration: number) {
  return duration % 60
    ? Math.floor(duration / 60) + ':' + String(duration % 60).padStart(2, '0')
    : duration / 60 + ' min'
}

function floorsText(level: number, floors: number) {
  if (level === GameMode.Surprises) return t('mode.surprisesHint')
  if (floors === 1) return t('house.oneFloor')
  return t('house.floors', floors)
}

// The start menu: mode choice, records, theme, day or night and shop summary.
export function createMenu({ session, profile, touch, saveProfile, night }: MenuPorts) {
  const modes = [...document.querySelectorAll<HTMLButtonElement>('#modes button')]
  let level = session.saved?.mode ?? GameMode.Easy
  function syncOptions() {
    $('#theme').textContent = t(themeChoices[profile.theme])
    $('#theme').ariaLabel =
      t(themeChoices[profile.theme]) + ', ' + t('theme.change')
    $('#night').textContent = profile.night ? t('time.night') : t('time.day')
    $('#night').setAttribute('aria-pressed', String(profile.night))
    $('#shop').textContent = t('shop.title') + ' · ' + profile.coins + ' 🪙'
  }
  function refresh() {
    syncOptions()
    const [previous, best] = session.records(level, night())
    $('#last').textContent = String(previous)
    $('#best').textContent = '★ ' + best
    const duration = modeFor(session.configuration.current, level).seconds
    const floors = traitsOf(level)!.floors
    $('#details').textContent =
      level === GameMode.Challenge
        ? t('challenge.details', session.configuration.current.stages[0].seconds)
        : durationText(duration) +
          ' · ' +
          floorsText(level, floors) +
          ' · ' +
          20 * floors +
          ' ' +
          t('score.coins')
    modes.forEach((b, i) => b.setAttribute('aria-pressed', String(i === level)))
  }
  modes.forEach(
    (b, i) =>
      (b.onclick = () => {
        level = i
        refresh()
      }),
  )
  $('#theme').onclick = () => {
    profile.theme = (profile.theme + 1) % themeChoices.length
    saveProfile()
    syncOptions()
  }
  $('#night').onclick = () => {
    profile.night = !profile.night
    saveProfile()
    refresh()
  }
  $('#play').classList.toggle('touch', touch)
  const help = document.querySelector('dialog')!
  $('#help').onclick = () => help.showModal()
  $('#close').onclick = () => help.close()
  return {
    get level() {
      return level
    },
    setLevel(next: GameMode) {
      level = next
    },
    refresh,
    syncOptions,
  }
}
