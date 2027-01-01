import type { Entry } from '../schema.ts'

export default {
  id: 'castle',
  slot: 2,
  game: {
    choice: 2,
    weight: 1,
    cycle: 4,
    sleepDog: false,
    recipe: ['bridge', 'passage', ['armor']],
    powers: ['speed', 'clock', 'disguise'],
    web: true,
    extras: 5,
  },
  art: {
    wall: '#5a627b',
    emblem: 'shield',
    paint: '#b33452',
    style: 'stone',
    badge: 'castle',
    displays: ['shield', 'flower', 'shield'],
    color: '#8e5446',
    planks: ['#b2b9cb', '#a3acbe', '#bdc8d6', '#a2adbf'],
  },
  text: { name: 'theme.castle' },
} as const satisfies Entry<'houses'>
