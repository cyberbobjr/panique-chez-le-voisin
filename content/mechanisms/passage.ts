import type { Entry } from '../schema.ts'

export default {
  id: 'passage',
  slot: 5,
  game: {
    effect: 'passage',
    placement: 'passage',
    length: [1, 1],
    phases: ['idle', 'open'],
    sound: 'passage',
    gap: 8,
    eligible: [],
  },
  art: { style: 'passage' },
  text: {
    tip: 'mech.passage',
    revealPassage: 'action.revealPassage',
    crossPassage: 'action.crossPassage',
  },
} as const satisfies Entry<'mechanisms'>
