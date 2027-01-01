import type { Entry } from '../schema.ts'

export default {
  id: 'vacuum',
  slot: 0,
  game: {
    effect: 'vacuum',
    placement: 'line',
    length: [5, 2],
    phases: ['idle'],
    sound: 'vacuum',
    speed: 1.25,
    eligible: [],
    bump: 0.18,
    immunity: 1.5,
  },
  art: { style: 'vacuum' },
  text: { tip: 'mech.vacuum' },
} as const satisfies Entry<'mechanisms'>
