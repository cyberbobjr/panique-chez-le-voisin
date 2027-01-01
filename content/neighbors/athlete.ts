import type { Entry } from '../schema.ts'

export default {
  id: 'athlete',
  slot: 3,
  game: {
    role: 'owner',
    behavior: 'athlete',
    weights: { easy: 0, normal: 0, hard: 15, challenge: 15 },
    from: 7,
    fast: true,
    phases: ['ready', 'sprint', 'recover'],
    timing: { sprint: [1.2, 0.5, 2], recovery: [3, 2, 10] },
    tuning: { ready: 0.8, sprintFactor: 1.55, recoveryFactor: 0.55 },
  },
  art: { style: 'athlete' },
  text: {
    name: 'neighbor.athlete',
    trait: 'neighbor.trait.athlete',
    tip: 'neighbor.tip.athlete',
  },
} as const satisfies Entry<'neighbors'>
