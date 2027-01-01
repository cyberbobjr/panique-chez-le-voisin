import type { Entry } from '../schema.ts'

export default {
  id: 'district',
  slot: 18,
  game: { signal: 'district', threshold: 1, scope: 'profile' },
  art: {},
  text: { name: 'award.district', tip: 'award.tip.district' },
} as const satisfies Entry<'awards'>
