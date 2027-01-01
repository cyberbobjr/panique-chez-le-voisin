import type { Entry } from '../schema.ts'

export default {
  id: 'detective',
  slot: 2,
  game: {
    role: 'owner',
    behavior: 'detective',
    weights: { easy: 0, normal: 20, hard: 20, challenge: 15 },
    from: 4,
    fast: true,
    phases: ['track'],
    timing: { tracks: [4, 1, 10] },
    tuning: { trackRange: 4, quietLife: 0.35 },
  },
  art: { style: 'detective' },
  text: {
    name: 'neighbor.detective',
    trait: 'neighbor.trait.detective',
    tip: 'neighbor.tip.detective',
  },
} as const satisfies Entry<'neighbors'>
