import type { Entry } from '../schema.ts'

export default {
  id: 'tv',
  slot: 0,
  game: {
    effect: 'tv',
    use: 'turnOnTv',
    repair: 'screen',
    seconds: 6,
    trigger: 'immediate',
    target: 'owner',
    sound: 'action',
    wake: 6,
  },
  art: { icon: '📺' },
  text: { turnOnTv: 'action.turnOnTv' },
} as const satisfies Entry<'mischief'>
