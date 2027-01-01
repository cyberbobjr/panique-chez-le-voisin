import type { Entry } from '../schema.ts'

export default {
  id: 'quietFloor',
  slot: 20,
  game: { signal: 'quietFloor', threshold: 1, scope: 'house' },
  art: {},
  text: { name: 'award.quietFloor', tip: 'award.tip.quietFloor' },
} as const satisfies Entry<'awards'>
