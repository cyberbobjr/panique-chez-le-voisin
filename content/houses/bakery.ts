import type { Entry } from '../schema.ts'

export default {
  id: 'bakery',
  slot: 4,
  game: {
    choice: 4,
    weight: 1,
    cycle: 2,
    sleepDog: false,
    recipe: [['chocolate', 'flour']],
    powers: ['speed', 'magnet', 'disguise'],
    web: false,
    extras: 5,
  },
  art: {
    wall: '#853d4c',
    emblem: 'cake',
    paint: '#ea7486',
    style: 'pastry',
    badge: 'house',
    displays: ['cake', 'sack', 'roller', 'bowl', 'biscuits'],
    color: '#af5744',
    planks: [],
  },
  text: { name: 'theme.bakery' },
} as const satisfies Entry<'houses'>
