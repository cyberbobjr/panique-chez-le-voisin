import type { Entry } from '../schema.ts'

export default {
  id: 'frog',
  slot: 6,
  game: { price: 25 },
  art: { style: 6, dance: ['scaleY(.65)', 'translateY(-22px)'], duration: 780 },
  text: { name: 'costume.frog' },
} as const satisfies Entry<'costumes'>
