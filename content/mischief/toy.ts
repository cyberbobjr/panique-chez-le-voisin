import type { Entry } from '../schema.ts'

export default {
  id: 'toy',
  slot: 2,
  game: {
    effect: 'toy',
    use: 'dropToy',
    repair: 'decoy',
    seconds: 2,
    trigger: 'sight',
    target: 'owner',
    sound: 'action',
    pickup: 'takeToy',
    inventory: 'toy',
  },
  art: { icon: '🧸', sprite: 'toy' },
  text: { dropToy: 'action.dropToy', takeToy: 'action.takeToy' },
} as const satisfies Entry<'mischief'>
