import type { Entry } from '../schema.ts'

export default {
  id: 'coin',
  slot: 0,
  game: { effect: 'coin', reward: 1, count: 20 },
  art: { icon: '🪙' },
  text: { name: 'object.coin' },
} as const satisfies Entry<'objects'>
