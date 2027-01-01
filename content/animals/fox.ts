import type { Entry } from '../schema.ts'

export default {
  id: 'fox',
  slot: 3,
  game: { price: 30 },
  art: { style: 3 },
  text: { name: 'animal.fox' },
} as const satisfies Entry<'animals'>
