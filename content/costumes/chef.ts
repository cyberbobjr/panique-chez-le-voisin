import type { Entry } from '../schema.ts'

export default {
  id: 'chef',
  slot: 5,
  game: { price: 15 },
  art: {
    style: 5,
    dance: ['scale(1.2,.8)', 'scale(.9,1.1) translateY(-8px)'],
    duration: 780,
  },
  text: { name: 'costume.chef' },
} as const satisfies Entry<'costumes'>
