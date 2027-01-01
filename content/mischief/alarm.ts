import type { Entry } from '../schema.ts'

export default {
  id: 'alarm',
  slot: 1,
  game: {
    effect: 'alarm',
    use: 'setAlarm',
    repair: 'ring',
    seconds: 3,
    trigger: 'delayed',
    target: 'owner',
    sound: 'action',
    wake: 6,
  },
  art: { icon: '⏰', sprite: 'alarm' },
  text: { setAlarm: 'action.setAlarm' },
} as const satisfies Entry<'mischief'>
