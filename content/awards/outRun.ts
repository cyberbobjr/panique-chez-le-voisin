import type { Entry } from '../schema.ts'

export default {
  id: 'outRun',
  slot: 14,
  game: { signal: 'outRun', threshold: 1, scope: 'house' },
  art: {},
  text: { name: 'award.outRun', tip: 'award.tip.outRun' },
} as const satisfies Entry<'awards'>
