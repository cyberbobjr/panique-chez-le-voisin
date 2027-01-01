import type { Entry } from '../schema.ts'

export default {
  id: 'handyman',
  slot: 5,
  game: {
    role: 'owner',
    behavior: 'handyman',
    weights: { easy: 0, normal: 15, hard: 20, challenge: 15 },
    from: 5,
    fast: false,
    phases: ['repair'],
    timing: { repair: [1.5, 0.5, 3] },
    tuning: { reach: 1.35 },
  },
  art: { style: 'handyman' },
  text: {
    name: 'neighbor.handyman',
    trait: 'neighbor.trait.handyman',
    tip: 'neighbor.tip.handyman',
  },
} as const satisfies Entry<'neighbors'>
