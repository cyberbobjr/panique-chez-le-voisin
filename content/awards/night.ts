import type { Entry } from '../schema.ts'

export default {
  id: 'night',
  slot: 5,
  game: { signal: 'night', threshold: 10, scope: 'profile' },
  art: {},
  text: { name: 'award.night', tip: 'award.tip.night' },
} as const satisfies Entry<'awards'>
