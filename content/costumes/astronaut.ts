import type { Entry } from '../schema.ts'

export default {
  id: 'astronaut',
  slot: 10,
  game: { price: 75 },
  art: {
    style: 10,
    dance: [
      'translateY(-13px) rotate(-20deg)',
      'translateY(-17px) rotate(15deg)',
    ],
    duration: 1350,
  },
  text: { name: 'costume.astronaut' },
} as const satisfies Entry<'costumes'>
