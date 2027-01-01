import type { Entry } from '../schema.ts'

export default {
  id: 'dino',
  slot: 9,
  game: { price: 55 },
  art: {
    style: 9,
    dance: ['translateY(-6px) scale(1.15)', 'translateY(4px) scaleY(.85)'],
    duration: 780,
  },
  text: { name: 'costume.dino' },
} as const satisfies Entry<'costumes'>
