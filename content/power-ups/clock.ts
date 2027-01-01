import type { Entry } from '../schema.ts'

export default {
  id: 'clock',
  slot: 3,
  game: {
    token: '⏰',
    seconds: 15,
    effect: { instant: 'clock' },
    eligible: [],
  },
  art: { icon: '⏰' },
  text: { name: 'power.clock' },
} as const satisfies Entry<'power-ups'>
