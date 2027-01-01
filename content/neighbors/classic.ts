import type { Entry } from '../schema.ts'

export default {
  id: 'classic',
  slot: 0,
  game: {
    role: 'owner',
    behavior: 'classic',
    weights: { easy: 60, normal: 20, hard: 15, challenge: 20 },
    from: 1,
    fast: false,
    phases: [],
    timing: {},
    tuning: {},
  },
  art: { style: 'classic' },
  text: {
    name: 'neighbor.classic',
    trait: 'neighbor.trait.classic',
    tip: 'neighbor.tip.classic',
  },
} as const satisfies Entry<'neighbors'>
