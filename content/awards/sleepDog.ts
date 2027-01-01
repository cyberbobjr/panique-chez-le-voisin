import type { Entry } from '../schema.ts'

export default {
  id: 'sleepDog',
  slot: 21,
  game: { signal: 'sleepDog', threshold: 1, scope: 'house' },
  art: {},
  text: { name: 'award.sleepDog', tip: 'award.tip.sleepDog' },
} as const satisfies Entry<'awards'>
