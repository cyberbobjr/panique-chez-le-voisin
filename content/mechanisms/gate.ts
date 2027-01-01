import type { Entry } from '../schema.ts'

export default {
  id: 'gate',
  slot: 2,
  game: {
    effect: 'gate',
    placement: 'barrier',
    length: [1, 1],
    phases: ['idle', 'warning', 'active', 'recovery'],
    sound: 'gate',
    cycle: { warning: 0.9, active: 'barrier', recovery: 0.4 },
    eligible: [],
  },
  art: { style: 'gate' },
  text: { tip: 'mech.gate' },
} as const satisfies Entry<'mechanisms'>
