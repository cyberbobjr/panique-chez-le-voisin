import type { Entry } from '../schema.ts'

export default {
  id: 'goodDog',
  slot: 17,
  game: { signal: 'goodDog', threshold: 1, scope: 'house' },
  art: {},
  text: { name: 'award.goodDog', tip: 'award.tip.goodDog' },
} as const satisfies Entry<'awards'>
