import type { Entry } from '../schema.ts'

export default {
  id: 'creak',
  slot: 1,
  game: {
    effect: 'creak',
    placement: 'single',
    length: [1, 1],
    phases: ['idle'],
    sound: 'creak',
    eligible: [],
    noise: 2,
    pulse: 0.6,
  },
  art: { style: 'creak' },
  text: { tip: 'mech.creak' },
} as const satisfies Entry<'mechanisms'>
