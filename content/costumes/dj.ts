import type { Entry } from '../schema.ts'

export default {
  id: 'dj',
  slot: 8,
  game: { price: 45 },
  art: {
    style: 8,
    dance: [
      'rotate(-15deg) translateY(-5px)',
      'rotate(15deg) translateY(-5px)',
    ],
    duration: 780,
  },
  text: { name: 'costume.dj' },
} as const satisfies Entry<'costumes'>
