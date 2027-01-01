import type { Entry } from '../schema.ts'

export default {
  id: 'fish',
  slot: 25,
  game: { signal: 'fish', threshold: 1, scope: 'house' },
  art: {},
  text: { name: 'award.fish', tip: 'award.tip.fish' },
} as const satisfies Entry<'awards'>
