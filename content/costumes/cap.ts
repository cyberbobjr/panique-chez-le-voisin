import type { Entry } from '../schema.ts'

export default {
  id: 'cap',
  slot: 3,
  game: { price: 40 },
  art: {
    style: 3,
    dance: [
      'translateX(-11px) rotate(-12deg)',
      'translateX(11px) rotate(12deg)',
    ],
    duration: 780,
  },
  text: { name: 'costume.cap' },
} as const satisfies Entry<'costumes'>
