import type { Entry } from '../schema.ts'

export default {
  id: 'aquarium',
  slot: 3,
  game: {
    choice: 3,
    weight: 1,
    cycle: 5,
    sleepDog: false,
    recipe: ['tunnel', ['wet', 'jet']],
    powers: ['magnet', 'clock'],
    web: false,
    extras: 4,
  },
  art: {
    wall: '#145682',
    emblem: 'fish',
    paint: '#1893c3',
    style: 'water',
    badge: 'house',
    displays: ['fish', 'fish', 'fish'],
    color: '#1d87af',
    planks: ['#63c7cc', '#74d5d9', '#69cbd7', '#80d9dd'],
  },
  text: { name: 'theme.aquarium' },
} as const satisfies Entry<'houses'>
