import type { Entry } from '../schema.ts'

export default {
  id: 'spring',
  slot: 15,
  game: {
    effect: 'spring',
    placement: 'line',
    length: [6, 3],
    phases: ['idle'],
    sound: 'spring',
    jump: 0.6,
    eligible: [],
  },
  art: { style: 'spring' },
  text: { tip: 'mech.spring', jump: 'action.jump' },
} as const satisfies Entry<'mechanisms'>
