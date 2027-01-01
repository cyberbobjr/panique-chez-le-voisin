import type { Entry } from '../schema.ts'

export default {
  id: 'pilot',
  slot: 4,
  game: { price: 60 },
  art: {
    style: 4,
    dance: ['rotate(-20deg)', 'translate(18px,-10px) rotate(20deg)'],
    duration: 780,
  },
  text: { name: 'costume.pilot' },
} as const satisfies Entry<'costumes'>
