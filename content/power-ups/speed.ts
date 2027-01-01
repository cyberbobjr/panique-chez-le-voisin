import type { Entry } from '../schema.ts'

export default {
  id: 'speed',
  slot: 0,
  game: {
    token: '⚡',
    seconds: 5,
    effect: { timer: 'speed', speed: 6.7, hearing: 1 },
    eligible: [],
  },
  art: { icon: '⚡' },
  text: { name: 'power.speed' },
} as const satisfies Entry<'power-ups'>
