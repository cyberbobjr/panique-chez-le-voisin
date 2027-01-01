import type { Entry } from '../schema.ts'

export default {
  id: 'toys',
  slot: 5,
  game: {
    choice: 5,
    weight: 1,
    cycle: 3,
    sleepDog: false,
    recipe: ['train', 'spring', ['car']],
    powers: ['clock', 'magnet'],
    web: false,
    extras: 4,
  },
  art: {
    wall: '#255572',
    emblem: 'bear',
    paint: '#18a399',
    style: 'blocks',
    badge: 'house',
    displays: ['bear', 'blocks', 'track', 'gift', 'car'],
    color: '#396193',
    planks: [],
  },
  text: { name: 'theme.toys' },
} as const satisfies Entry<'houses'>
