import type { Entry } from '../schema.ts'

export default {
  id: 'vent',
  slot: 5,
  game: { effect: 'vent', reward: 0 },
  art: { icon: '↔' },
  text: { name: 'object.vent', useVent: 'action.useVent' },
} as const satisfies Entry<'objects'>
