import type { Entry } from '../schema.ts'

export default {
  id: 'ninja',
  slot: 1,
  game: { price: 10 },
  art: {
    style: 1,
    dance: ['translateY(-14px) rotate(180deg)', 'rotate(360deg)'],
    duration: 780,
  },
  text: { name: 'costume.ninja' },
} as const satisfies Entry<'costumes'>
