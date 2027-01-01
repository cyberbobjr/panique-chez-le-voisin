import type { Entry } from '../schema.ts'

export default {
  id: 'birthday',
  slot: 32,
  game: { signal: 'birthday', threshold: 3, scope: 'house' },
  art: {},
  text: { name: 'award.birthday', tip: 'award.tip.birthday' },
} as const satisfies Entry<'awards'>
