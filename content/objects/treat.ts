import type { Entry } from '../schema.ts'

export default {
  id: 'treat',
  slot: 1,
  game: { effect: 'treat', reward: 0 },
  art: { icon: '🍪' },
  text: { name: 'object.treat', feedDog: 'action.feedDog' },
} as const satisfies Entry<'objects'>
