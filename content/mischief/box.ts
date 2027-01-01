import type { Entry } from '../schema.ts'

export default {
  id: 'box',
  slot: 4,
  game: {
    effect: 'box',
    use: 'wearBox',
    repair: false,
    seconds: 0,
    trigger: 'conceal',
    target: 'player',
    sound: 'action',
    release: 'leaveBox',
    inventory: 'box',
    speed: 1.5,
    visible: 1.5,
  },
  art: { icon: '📦', sprite: 'box' },
  text: { wearBox: 'action.wearBox', leaveBox: 'action.leaveBox' },
} as const satisfies Entry<'mischief'>
