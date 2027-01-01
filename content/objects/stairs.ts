import type { Entry } from '../schema.ts'

export default {
  id: 'stairs',
  slot: 6,
  game: { effect: 'stairs', reward: 0 },
  art: { icon: '↕' },
  text: { goUp: 'action.goUp', goDown: 'action.goDown' },
} as const satisfies Entry<'objects'>
