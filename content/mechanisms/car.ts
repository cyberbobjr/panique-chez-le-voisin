import type { Entry } from '../schema.ts'

export default {
  id: 'car',
  slot: 13,
  game: {
    effect: 'car',
    placement: 'line',
    length: [5, 2],
    phases: ['idle'],
    sound: 'car',
    speed: 2.6,
    eligible: [],
    bump: 0.18,
    immunity: 1.5,
  },
  art: { style: 'car' },
  text: { tip: 'mech.car' },
} as const satisfies Entry<'mechanisms'>
