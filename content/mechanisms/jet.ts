import type { Entry } from '../schema.ts'

export default {
  id: 'jet',
  slot: 9,
  game: {
    effect: 'jet',
    placement: 'jet',
    length: [1, 1],
    phases: ['idle', 'warning', 'active', 'recovery'],
    sound: 'jet',
    cycle: { warning: 0.9, active: 0.55, recovery: 0.4 },
    immunity: 1.2,
    gap: 3,
    eligible: [],
    pulse: 0.45,
  },
  art: { style: 'jet' },
  text: { tip: 'mech.jet' },
} as const satisfies Entry<'mechanisms'>
