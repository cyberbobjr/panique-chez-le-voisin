import type { Entry } from '../schema.ts'

export default {
  id: 'sleeper',
  slot: 1,
  game: {
    role: 'owner',
    behavior: 'sleeper',
    weights: { easy: 40, normal: 25, hard: 15, challenge: 20 },
    from: 2,
    fast: false,
    phases: ['sleep', 'wake'],
    timing: { sleep: [5, 2, 15] },
    tuning: { awake: 6, wake: 0.8, sneakRadius: 2 },
  },
  art: { style: 'sleeper' },
  text: {
    name: 'neighbor.sleeper',
    trait: 'neighbor.trait.sleeper',
    tip: 'neighbor.tip.sleeper',
  },
} as const satisfies Entry<'neighbors'>
