import type { Entry } from '../schema.ts'

export default {
  id: 'vent',
  slot: 2,
  game: { signal: 'vent', threshold: 1, scope: 'profile' },
  art: {},
  text: { name: 'award.vent', tip: 'award.tip.vent' },
} as const satisfies Entry<'awards'>
