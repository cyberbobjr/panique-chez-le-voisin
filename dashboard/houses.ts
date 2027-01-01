import { events } from '../shared/domain/catalog.generated.ts'
import {
  fields,
  bounds,
  presets,
  type HouseSettings,
} from '../shared/domain/settings.ts'
import { themes } from '../shared/domain/profile.ts'
import { GameMode, rowModes } from '../shared/domain/modes.ts'
import { modeTitle, tierTitle, t } from './translations.ts'

export function houseControls() {
  let value: HouseSettings[]
  const root = document.querySelector<HTMLElement>('#houses')!
  function render(rows = presets) {
    value = structuredClone(rows)
    root.replaceChildren()
    value.forEach((row, i) => {
      while (row.weights.length < themes.length) row.weights.push(0)
      while (row.events.length < Object.keys(events).length) row.events.push(0)
      const panel = document.createElement('details')
      const title = document.createElement('summary')
      const heading = () =>
        (title.textContent =
          i < rowModes.length
            ? modeTitle(rowModes[i])
            : modeTitle(GameMode.Challenge) + ' · ' + tierTitle() + ' ' + row.from)
      heading()
      panel.append(title)
      root.append(panel)
      function group() {
        const div = document.createElement('div')
        div.className = 'fields'
        panel.append(div)
        return div
      }
      let section = group()
      function field(
        text: string,
        current: number,
        min: number,
        max: number,
        change: (n: number) => void,
      ) {
        const label = document.createElement('label')
        const input = document.createElement('input')
        const toggle = max === 1
        Object.assign(input, {
          type: toggle ? 'checkbox' : 'number',
          min,
          max,
          step: 1,
          required: !toggle,
          value: current,
          checked: !!current,
        })
        input.oninput = () =>
          change(toggle ? Number(input.checked) : input.valueAsNumber)
        label.append(text, input)
        section.append(label)
      }
      if (i > 4)
        field(tierTitle(), row.from, 2, 9999, (n) => {
          row.from = n
          heading()
        })
      row.weights.forEach((w, k) =>
        field(t(themes[k]), w, 0, 100, (n) => (row.weights[k] = n)),
      )
      section = group()
      for (const k of fields) {
        if (k === 'delay') {
          if (i < 3) break
          section = group()
          Object.values(events).forEach(({ id }, j) =>
            field(
              t(`ev.${id}`),
              row.events[j],
              0,
              1,
              (n) => (row.events[j] = n),
            ),
          )
          section = group()
        }
        field(
          t(`houses.${k}`),
          row[k],
          bounds[k][0],
          bounds[k][1],
          (n) => (row[k] = n),
        )
      }
    })
  }
  return { render, read: () => value }
}
