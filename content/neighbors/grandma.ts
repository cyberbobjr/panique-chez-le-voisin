import type { Entry } from '../schema.ts'

export default {
  id: 'grandma',
  slot: 4,
  game: {
    role: 'owner',
    behavior: 'grandma',
    weights: { easy: 0, normal: 20, hard: 15, challenge: 15 },
    from: 3,
    fast: false,
    phases: ['inspect'],
    timing: { inspection: [2.5, 2, 8] },
    tuning: { grandmaFactor: 0.72, inspectCooldown: 5 },
  },
  art: { style: 'grandma' },
  text: {
    name: 'neighbor.grandma',
    trait: 'neighbor.trait.grandma',
    tip: 'neighbor.tip.grandma',
  },
} as const satisfies Entry<'neighbors'>
