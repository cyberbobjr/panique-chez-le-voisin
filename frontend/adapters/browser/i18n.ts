import {
  dictionary,
  messages,
  languageNames,
  powers as icons,
} from './catalog.generated.ts'
import {
  powers,
  objects,
  props,
  traps,
} from '../../../shared/domain/catalog.generated.ts'

export { languageNames }
export const languages = Object.keys(languageNames)
export type TextKey = keyof typeof dictionary | keyof typeof messages | ''
const table = new Map<string, readonly string[]>(
  Object.entries({ ...dictionary, ...messages }),
)
export function textKey(value: string | undefined): TextKey {
  if (!value || !table.has(value)) throw Error('Unknown translation: ' + value)
  return value as TextKey
}
export const modes = [
  'mode.easy',
  'mode.normal',
  'mode.hard',
  'mode.challenge',
  'mode.surprises',
] as const satisfies readonly TextKey[]
export const help = Object.keys(messages)
  .filter(
    (key) =>
      key.startsWith('help.') && key !== 'help.title' && key !== 'help.intro',
  )
  .map(textKey)
const parameters = new Map<TextKey, number[]>([
  ['help.distractions', [props.alarm.seconds]],
  ['help.chest', [objects.chest.reward]],
  ['help.vents', [traps.web.seconds]],
  ['help.powers', [powers.clock.seconds, powers.feather.seconds]],
])
for (const power of Object.values(powers))
  parameters.set(icons[power.id].name, [power.seconds])
for (const item of Object.values(objects))
  if (item.reward) parameters.set(textKey('object.' + item.id), [item.reward])

let index = 0
export function setLanguage(code: string) {
  const lower = code.toLowerCase()
  index = languages.indexOf(lower)
  if (index < 0) index = Math.max(0, languages.indexOf(lower.split('-')[0]))
  return languages[index]
}
export function t(key: TextKey, ...values: number[]) {
  if (key === '') return ''
  const text = table.get(key)![index]
  if (!values.length) values = parameters.get(key) ?? values
  return values.length
    ? text.replace(/\{(\d+)\}/g, (_, n) => String(values[n]))
    : text
}
