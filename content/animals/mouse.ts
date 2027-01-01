import type { Entry } from '../schema.ts'

export default {
  id: 'mouse',
  slot: 1,
  game: { price: 10 },
  art: { style: 1 },
  text: { name: 'animal.mouse' },
} as const satisfies Entry<'animals'>
