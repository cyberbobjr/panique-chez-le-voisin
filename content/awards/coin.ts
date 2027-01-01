import type { Entry } from '../schema.ts'

export default {
  id: 'coin',
  slot: 0,
  game: { signal: 'coin', threshold: 1, scope: 'profile' },
  art: {},
  text: { name: 'award.coin', tip: 'award.tip.coin' },
} as const satisfies Entry<'awards'>
