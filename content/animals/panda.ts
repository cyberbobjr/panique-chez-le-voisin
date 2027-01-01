import type { Entry } from '../schema.ts'

export default {
  id: 'panda',
  slot: 5,
  game: { price: 50 },
  art: { style: 5 },
  text: { name: 'animal.panda' },
} as const satisfies Entry<'animals'>
