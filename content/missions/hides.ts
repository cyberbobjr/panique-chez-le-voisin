import type { Entry } from '../schema.ts'

export default {
  id: 'hides',
  slot: 1,
  game: { signal: 'hides', threshold: 2 },
  art: {},
  text: { name: 'mission.hides' },
} as const satisfies Entry<'missions'>
