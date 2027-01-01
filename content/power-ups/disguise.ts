import type { Entry } from '../schema.ts'

export default {
  id: 'disguise',
  slot: 1,
  game: { token: '🕶️', seconds: 5, effect: { timer: 'ghost' }, eligible: [] },
  art: { icon: '🕶️' },
  text: { name: 'power.disguise' },
} as const satisfies Entry<'power-ups'>
