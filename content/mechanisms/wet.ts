import type { Entry } from '../schema.ts'

export default {
  id: 'wet',
  slot: 8,
  game: {
    effect: 'wet',
    placement: 'line',
    length: [3, 2],
    phases: ['idle'],
    sound: 'wet',
    eligible: [],
  },
  art: { style: 'wet' },
  text: { tip: 'mech.wet' },
} as const satisfies Entry<'mechanisms'>
