import type { Entry } from '../schema.ts'

export default {
  id: 'slip',
  slot: 3,
  game: { signal: 'slip', threshold: 1, scope: 'profile' },
  art: {},
  text: { name: 'award.slip', tip: 'award.tip.slip' },
} as const satisfies Entry<'awards'>
