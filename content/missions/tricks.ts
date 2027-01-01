import type { Entry } from '../schema.ts'

export default {
  id: 'tricks',
  slot: 2,
  game: { signal: 'tricks', threshold: 3 },
  art: {},
  text: { name: 'mission.tricks' },
} as const satisfies Entry<'missions'>
