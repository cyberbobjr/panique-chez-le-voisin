import type { Entry } from '../schema.ts'

export default {
  id: 'rabbit',
  slot: 4,
  game: { price: 40 },
  art: { style: 4 },
  text: { name: 'animal.rabbit' },
} as const satisfies Entry<'animals'>
