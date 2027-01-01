import type { Entry } from '../schema.ts'

export default {
  id: 'explorer',
  slot: 33,
  game: { signal: 'explorer', threshold: 1, scope: 'profile' },
  art: {},
  text: { name: 'award.explorer', tip: 'award.tip.explorer' },
} as const satisfies Entry<'awards'>
