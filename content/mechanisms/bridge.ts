import type { Entry } from '../schema.ts'

export default {
  id: 'bridge',
  slot: 7,
  game: {
    effect: 'bridge',
    placement: 'barrier',
    length: [1, 1],
    phases: ['idle', 'warning', 'active', 'recovery'],
    sound: 'bridge',
    cycle: { warning: 0.9, active: 'barrier', recovery: 0.4 },
    eligible: [],
  },
  art: { style: 'bridge' },
  text: { tip: 'mech.bridge' },
} as const satisfies Entry<'mechanisms'>
