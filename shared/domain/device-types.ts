// The contract between the device modules: catalog specs by effect, the state
// a hook receives and the values it returns. Hooks live in device-rules.ts.
import type { devices } from './catalog.generated.ts'
import type { ActionId } from './actions.ts'
import type { DeviceEffect } from './device-traits.ts'
import type { Mechanism } from './mechanism.ts'
import type { Scene } from './house-state.ts'

export type DeviceSpec = (typeof devices)[keyof typeof devices]
type SpecMap = { [E in DeviceEffect]: Extract<DeviceSpec, { effect: E }> }
export type SpecOf<E extends DeviceEffect> = SpecMap[E]
export type Cycled = 'gate' | 'bridge' | 'train' | 'jet'
export type Stride = { x: number; y: number; speed: number }
export type Step<E extends DeviceEffect> = {
  g: Scene
  m: Mechanism
  spec: SpecOf<E>
  z: number
  players: Scene[]
  dt: number
}
export type Touch = { old: number; n: number; entered: boolean }
export type Act = {
  what: ActionId
  n: number
  target: number
  clear: () => boolean
}
export type Outcome = 'feedback' | 'silent'
