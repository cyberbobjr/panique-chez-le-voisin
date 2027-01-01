import type { Entry } from '../schema.ts'

export default {
  id: 'chocolate',
  slot: 11,
  game: {
    effect: 'chocolate',
    placement: 'single',
    length: [1, 1],
    phases: ['idle'],
    sound: 'chocolate',
    sticky: 0.9,
    eligible: [],
  },
  art: { style: 'chocolate' },
  text: { tip: 'mech.chocolate' },
} as const satisfies Entry<'mechanisms'>
