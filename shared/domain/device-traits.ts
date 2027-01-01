// What each device effect means for placement, visibility and blocking. These
// flags are read by placement, barriers and sight, so they live apart from the
// hooks in device-rules.ts and never pull the simulation into those modules.
import { devices } from './catalog.generated.ts'
import type { Device } from './mechanism.ts'

export type DeviceEffect = (typeof devices)[keyof typeof devices]['effect']

export type DeviceTraits = {
  // Placement
  avoidsHiding?: true
  rooms?: true
  sidesClear?: true
  oddLength?: true
  middleAnchor?: true
  endsInOtherRoom?: number
  cleaning?: true
  // Visibility and blocking. `barrier` names the squares that close:
  // the anchor only, or every cell of the device.
  interior?: true
  shade?: true
  barrier?: 'anchor' | 'cells'
}

export const deviceTraits: { [E in DeviceEffect]: DeviceTraits } = {
  vacuum: { cleaning: true, avoidsHiding: true },
  car: { avoidsHiding: true },
  creak: {},
  gate: { barrier: 'cells', shade: true },
  belt: {},
  sensor: {},
  passage: {},
  armor: {},
  bridge: { barrier: 'cells' },
  wet: {},
  jet: {},
  tunnel: { interior: true, endsInOtherRoom: 3 },
  chocolate: {},
  flour: {},
  train: {
    barrier: 'anchor',
    middleAnchor: true,
    oddLength: true,
    sidesClear: true,
  },
  spring: { rooms: true, avoidsHiding: true },
}

export function traitsOf(kind: Device): DeviceTraits {
  return deviceTraits[devices[kind].effect]
}
