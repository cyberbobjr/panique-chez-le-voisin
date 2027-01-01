import type { Entry } from '../schema.ts'

export default {
  id: 'trap',
  slot: 3,
  game: { signal: 'traps', threshold: 1 },
  art: {},
  text: { name: 'mission.trap' },
} as const satisfies Entry<'missions'>
