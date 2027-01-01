import type { Entry } from '../schema.ts'

export default {
  id: 'flour',
  slot: 12,
  game: {
    effect: 'flour',
    placement: 'single',
    length: [1, 1],
    phases: ['idle'],
    sound: 'flour',
    eligible: [],
  },
  art: { style: 'flour' },
  text: { tip: 'mech.flour' },
} as const satisfies Entry<'mechanisms'>
