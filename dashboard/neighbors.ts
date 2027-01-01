import { residents } from '../frontend/adapters/browser/catalog.generated.ts'
import {
  kinds,
  tracker,
  limits,
  standard,
  type Balance,
} from '../frontend/domain/neighbors.ts'
import { t } from './translations.ts'

const labels = {
  sleep: 'timing.sleep',
  sprint: 'timing.sprint',
  recovery: 'timing.recovery',
  tracks: 'timing.tracks',
  scent: 'timing.scent',
  inspection: 'timing.inspection',
  repair: 'timing.repair',
} as const

export function neighborControls() {
  const table = document.querySelector<HTMLTableElement>('#neighbors')!
  const timings = document.querySelector<HTMLElement>('#timings')!
  let value: Balance
  function input(
    parent: HTMLElement,
    name: string,
    current: number,
    min: number,
    max: number,
    step: number,
    change: (n: number) => void,
  ) {
    const field = document.createElement('input')
    Object.assign(field, {
      type: 'number',
      required: true,
      value: current,
      min,
      max,
      step,
      ariaLabel: name,
    })
    field.oninput = () => change(field.valueAsNumber)
    parent.append(field)
  }
  function render(balance = standard) {
    value = structuredClone(balance)
    for (let i = value.from.length; i < kinds.length; i++) {
      value.from.push(standard.from[i])
      for (const row of value.weights) row.push(0)
    }
    table.tBodies[0].replaceChildren()
    kinds.forEach((kind, i) => {
      const row = table.tBodies[0].insertRow()
      const name = t(residents[kind].name) + (kind === tracker.id ? ' (%)' : '')
      row.insertCell().textContent = name
      function field(
        n: number,
        min: number,
        max: number,
        change: (n: number) => void,
      ) {
        const col = table.rows[0].cells[row.cells.length].textContent
        input(row.insertCell(), name + ' · ' + col, n, min, max, 1, change)
      }
      for (const weights of value.weights)
        field(weights[i], 0, 100, (n) => (weights[i] = n))
      field(value.from[i], 1, 9999, (n) => (value.from[i] = n))
    })
    timings.replaceChildren()
    for (const key of Object.keys(labels) as Array<keyof typeof labels>) {
      const label = document.createElement('label')
      const title = t(labels[key]) + ' (s)'
      label.textContent = title
      const [min, max] = limits[key]
      input(
        label,
        title,
        value.seconds[key],
        min,
        max,
        0.1,
        (n) => (value.seconds[key] = n),
      )
      timings.append(label)
    }
  }
  return { render, read: () => value }
}
