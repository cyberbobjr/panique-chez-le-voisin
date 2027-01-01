import type { Entry } from '../schema.ts'

export default {
  id: 'key',
  slot: 2,
  game: { effect: 'key', reward: 0 },
  art: { icon: '🔑' },
  text: { name: 'object.key' },
} as const satisfies Entry<'objects'>
