import type { Entry } from '../schema.ts'

export default {
  id: 'feather',
  slot: 4,
  game: {
    token: '🪶',
    seconds: 10,
    effect: { timer: 'silence' },
    eligible: [],
  },
  art: { icon: '🪶' },
  text: { name: 'power.feather' },
} as const satisfies Entry<'power-ups'>
