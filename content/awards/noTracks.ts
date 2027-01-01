import type { Entry } from '../schema.ts'

export default {
  id: 'noTracks',
  slot: 13,
  game: { signal: 'noTracks', threshold: 1, scope: 'house' },
  art: {},
  text: { name: 'award.noTracks', tip: 'award.tip.noTracks' },
} as const satisfies Entry<'awards'>
