import type { Entry } from '../schema.ts'

export default {
  id: 'hide',
  slot: 7,
  game: { effect: 'hide', reward: 0 },
  art: { icon: '' },
  text: {
    name: 'object.hide',
    hide: 'action.hide',
    leaveHiding: 'action.leaveHiding',
  },
} as const satisfies Entry<'objects'>
