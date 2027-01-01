import { devices, objects, powers, props, traps } from './catalog.generated.ts'

// Generator 3 originally shipped with exactly these slot counts. An appended
// variant must not take over a prop, device or power in an existing house.
export const originalLayout = {
  devices: 16,
  objects: 8,
  powers: 5,
  props: 5,
  traps: 3,
}
export type Layout = Readonly<typeof originalLayout>
export const layout = {
  devices: Object.keys(devices).length,
  objects: Object.keys(objects).length,
  powers: Object.keys(powers).length,
  props: Object.keys(props).length,
  traps: Object.keys(traps).length,
}
const keys = Object.keys(layout) as (keyof Layout)[]
export function validLayout(value: Layout) {
  return (
    !!value &&
    Object.keys(value).length === keys.length &&
    keys.every(
      (k) =>
        Number.isInteger(value[k]) &&
        value[k] >= originalLayout[k] &&
        value[k] <= layout[k],
    )
  )
}
export const extended = (l: Layout) =>
  keys.some((k) => l[k] > originalLayout[k])
