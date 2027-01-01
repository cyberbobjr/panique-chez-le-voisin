import type { Entry } from '../schema.ts'

export default {
  id: 'monkey',
  slot: 2,
  game: { price: 20 },
  art: { style: 2 },
  text: { name: 'animal.monkey' },
} as const satisfies Entry<'animals'>
