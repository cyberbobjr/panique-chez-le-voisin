import type { Entry } from '../schema.ts'

export default {
  id: 'sensor',
  slot: 4,
  game: {
    effect: 'sensor',
    placement: 'sensor',
    length: [1, 1],
    phases: ['idle'],
    sound: 'sensor',
    clearance: 0.5,
    eligible: [],
    noise: 2,
    pulse: 2.5,
  },
  art: { style: 'sensor' },
  text: { tip: 'mech.sensor' },
} as const satisfies Entry<'mechanisms'>
