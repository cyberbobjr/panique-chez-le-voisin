import type { Entry } from '../schema.ts'

export default {
  id: 'web',
  slot: 2,
  game: {
    effect: 'slow',
    source: 'floor',
    target: 'player',
    consume: 'first',
    trigger: 'contact',
    repair: false,
    lifetime: 'contact',
    speed: 1.8,
    seconds: 2,
    gap: 1.5,
    baseCount: 1,
  },
  art: { icon: '🕸️' },
  text: { name: 'trap.web' },
} as const satisfies Entry<'traps'>
