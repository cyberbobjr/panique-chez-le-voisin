import type { Entry } from '../schema.ts'

export default {
  id: 'treasure',
  slot: 4,
  game: { effect: 'treasure', reward: 10 },
  art: { icon: '💎' },
  text: { name: 'object.treasure', takeTreasure: 'action.takeTreasure' },
} as const satisfies Entry<'objects'>
