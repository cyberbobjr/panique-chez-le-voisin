import type { Entry } from '../schema.ts'

export default {
  id: 'dog',
  slot: 6,
  game: {
    role: 'tracker',
    behavior: 'dog',
    weights: { easy: 0, normal: 12, hard: 25, challenge: 22 },
    from: 8,
    fast: false,
    phases: ['patrol', 'sniff', 'bark', 'eat', 'sleep', 'wake'],
    timing: { scent: [7, 2, 15] },
    tuning: {
      scentRange: 6,
      bark: 1,
      barkCooldown: 5,
      dogRange: 1.7,
      dogSpeed: 1.8,
      sniffSpeed: 2.85,
      treatRadius: 2.5,
      eat: 8,
    },
  },
  art: { style: 'dog' },
  text: {
    name: 'neighbor.dog',
    trait: 'neighbor.trait.dog',
    tip: 'neighbor.tip.dog',
    sleepDog: 'mech.sleepDog',
  },
} as const satisfies Entry<'neighbors'>
