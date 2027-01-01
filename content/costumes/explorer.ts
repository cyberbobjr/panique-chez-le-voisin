import type { Entry } from '../schema.ts'

export default {
  id: 'explorer',
  slot: 7,
  game: { price: 35 },
  art: {
    style: 7,
    dance: ['translateX(-14px) scaleX(-1)', 'translateX(14px)'],
    duration: 780,
  },
  text: { name: 'costume.explorer' },
} as const satisfies Entry<'costumes'>
