import type { Entry } from '../schema.ts'

export default {
  id: 'raccoon',
  slot: 0,
  game: { price: 0 },
  art: { style: 0 },
  text: { name: 'animal.raccoon' },
} as const satisfies Entry<'animals'>
