import type { Entry } from '../schema.ts'

export default {
  id: 'coins',
  slot: 0,
  game: { signal: 'score', threshold: 10 },
  art: {},
  text: { name: 'mission.coins' },
} as const satisfies Entry<'missions'>
