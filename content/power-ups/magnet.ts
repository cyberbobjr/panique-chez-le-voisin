import type { Entry } from '../schema.ts'

export default {
  id: 'magnet',
  slot: 2,
  game: {
    token: '🧲',
    seconds: 10,
    effect: { timer: 'magnet', range: 2.4 },
    eligible: [],
  },
  art: { icon: '🧲' },
  text: { name: 'power.magnet' },
} as const satisfies Entry<'power-ups'>
