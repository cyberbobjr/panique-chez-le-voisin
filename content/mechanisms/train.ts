import type { Entry } from '../schema.ts'

export default {
  id: 'train',
  slot: 14,
  game: {
    effect: 'train',
    placement: 'line',
    length: [7, 3],
    phases: ['idle', 'warning', 'active', 'recovery'],
    sound: 'train',
    cycle: { warning: 0.9, active: 1.6, recovery: 0.4 },
    eligible: [],
  },
  art: { style: 'train' },
  text: { tip: 'mech.train' },
} as const satisfies Entry<'mechanisms'>
