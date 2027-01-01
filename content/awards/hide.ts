import type { Entry } from '../schema.ts'

export default {
  id: 'hide',
  slot: 1,
  game: { signal: 'hide', threshold: 1, scope: 'profile' },
  art: {},
  text: { name: 'award.hide', tip: 'award.tip.hide' },
} as const satisfies Entry<'awards'>
