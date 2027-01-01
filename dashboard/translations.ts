import {
  languages,
  setLanguage,
  modes,
  t as game,
  textKey,
  type TextKey,
} from '../frontend/adapters/browser/i18n.ts'
import { messages } from './messages.generated.ts'
import { decodeUsage, type UsageCode } from '../shared/application/usage.ts'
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
export function usageTitle(code: UsageCode) {
  const usage = decodeUsage(code)!
  return (usage.style === 'coop' ? '② ' : '') + modeTitle(usage.mode)
}
export const tierTitle = () => t('stages.from')

export function translatePage(title: DashboardKey) {
  document.title = t('game.title') + ' · ' + t(title)
  for (const el of document.querySelectorAll<HTMLElement>('[data-t]'))
    el.textContent = t(dashboardKey(el.dataset.t))
}
