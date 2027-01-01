import type { Entry } from '../schema.ts'

export default {
  id: 'tunnel',
  slot: 10,
  game: {
    effect: 'tunnel',
    placement: 'line',
    length: [5, 3],
    phases: ['idle'],
    sound: 'tunnel',
    eligible: [],
  },
  art: { style: 'tunnel' },
  text: { tip: 'mech.tunnel' },
} as const satisfies Entry<'mechanisms'>
