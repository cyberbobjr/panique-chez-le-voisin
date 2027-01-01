import type { Entry } from '../schema.ts'

export default {
  id: 'door',
  slot: 3,
  game: {
    effect: 'door',
    use: 'closeDoor',
    repair: 'closed',
    seconds: 2.5,
    trigger: 'block',
    target: 'all',
    sound: 'action',
  },
  art: { icon: '🚪' },
  text: { closeDoor: 'action.closeDoor' },
} as const satisfies Entry<'mischief'>
