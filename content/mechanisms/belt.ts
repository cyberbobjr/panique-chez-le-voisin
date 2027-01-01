import type { Entry } from '../schema.ts'

export default {
  id: 'belt',
  slot: 3,
  game: {
    effect: 'belt',
    placement: 'line',
    length: [4, 2],
    phases: ['idle'],
    sound: 'belt',
    boost: 0.38,
    eligible: [],
  },
  art: { style: 'belt' },
  text: { tip: 'mech.belt' },
} as const satisfies Entry<'mechanisms'>
