import type { Entry } from '../schema.ts'

export default {
  id: 'armor',
  slot: 6,
  game: {
    effect: 'armor',
    placement: 'single',
    length: [1, 1],
    phases: ['idle', 'active', 'fallen'],
    sound: 'armor',
    fall: 0.55,
    eligible: [],
    noise: 3,
    pulse: 0.6,
  },
  art: { style: 'armor' },
  text: { tip: 'mech.armor' },
} as const satisfies Entry<'mechanisms'>
