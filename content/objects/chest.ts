import type { Entry } from '../schema.ts'

export default {
  id: 'chest',
  slot: 3,
  game: { effect: 'chest', reward: 5 },
  art: { icon: '🔒' },
  text: { name: 'object.chest', locked: 'object.locked.chest' },
} as const satisfies Entry<'objects'>
