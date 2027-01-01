import {
  languages,
  setLanguage,
  modes,
  t as game,
  textKey,
  type TextKey,
} from '../frontend/adapters/browser/i18n.ts'
import { messages } from './messages.generated.ts'
const language = setLanguage(
  localStorage.getItem('panique-language') || navigator.language,
)
document.documentElement.lang = language
const index = languages.indexOf(language)
export type DashboardKey = keyof typeof messages | TextKey
function own(key: string): key is keyof typeof messages {
  return Object.hasOwn(messages, key)
}
export function dashboardKey(key?: string): DashboardKey {
  return key && own(key) ? key : textKey(key)
}
export const t = (key: DashboardKey): string =>
  own(key) ? messages[key][index] : game(key)
export const modeTitle = (mode: number) => t(modes[mode])
// Usage indices 0–3 are solo, 4–7 co-op, 8 and 9 are Surprises.
export function usageTitle(i: number) {
  const duo = i >= 4 && i !== 8
  return (duo ? '② ' : '') + modeTitle(i >= 8 ? 4 : i % 4)
}
export const tierTitle = () => t('stages.from')

export function translatePage(title: DashboardKey) {
  document.title = t('game.title') + ' · ' + t(title)
  for (const el of document.querySelectorAll<HTMLElement>('[data-t]'))
    el.textContent = t(dashboardKey(el.dataset.t))
}
