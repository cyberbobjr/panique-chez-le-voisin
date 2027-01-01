import type { Entry } from '../schema.ts'

export default {
  id: 'peel',
  slot: 0,
  game: {
    effect: 'slip',
    source: 'banana',
    target: 'owner',
    consume: 'first',
    trigger: 'contact',
    repair: 'peel',
    lifetime: 'contact',
    use: 'dropPeel',
    inventory: 'bananas',
  },
  art: { icon: '🍌' },
  text: { dropPeel: 'action.dropPeel', name: 'trap.peel' },
} as const satisfies Entry<'traps'>
