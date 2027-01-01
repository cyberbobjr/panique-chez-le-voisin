import type { Entry } from '../schema.ts'

export default {
  id: 'classic',
  slot: 0,
  game: { price: 0 },
  art: {
    style: 0,
    dance: ['translateY(-13px)', 'translateY(0)'],
    duration: 780,
  },
  text: { name: 'costume.classic' },
} as const satisfies Entry<'costumes'>
