import type { Entry } from '../schema.ts'

export default {
  id: 'crown',
  slot: 2,
  game: { price: 25 },
  art: {
    style: 2,
    dance: ['translateY(4px) rotate(15deg)', 'translateY(2px) rotate(8deg)'],
    duration: 780,
  },
  text: { name: 'costume.crown' },
} as const satisfies Entry<'costumes'>
