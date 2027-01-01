import {
  duelFields,
  duelLimits,
  duelSettings,
  type DuelSettings,
  type Rules,
} from '../frontend/domain/rules.ts'
import { t } from './translations.ts'

export function duelControls() {
  const container = document.querySelector<HTMLElement>('#duel')!
  let value: DuelSettings
  const fields = duelFields.map((key) => {
    const [min, max] = duelLimits[key]
    const label = document.createElement('label')
    const input = document.createElement('input')
    Object.assign(input, {
      type: 'number',
      name: 'duel.' + key,
      min,
      max,
      step: 1,
      required: true,
    })
    input.oninput = () => (value[key] = input.valueAsNumber)
    label.append(t(`duel.${key}`) + ' (' + min + '–' + max + ' s)', input)
    container.append(label)
    return { key, input }
  })
  function render(rules: Rules) {
    value = { ...duelSettings(rules) }
    for (const { key, input } of fields) input.valueAsNumber = value[key]
  }
  return { render, read: () => value }
}
