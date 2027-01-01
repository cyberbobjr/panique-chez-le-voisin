import type { Entry } from '../schema.ts'

export default {
  id: 'villa',
  slot: 0,
  game: {
    choice: 0,
    weight: 1,
    cycle: 0,
    sleepDog: true,
    recipe: ['vacuum', ['creak']],
    powers: ['disguise', 'speed', 'clock'],
    web: true,
    extras: 5,
  },
  art: {
    wall: '#4e4656',
    emblem: 'flower',
    paint: '#d96f48',
    style: 'wood',
    badge: 'house',
    displays: [],
    color: '#241c38',
    planks: ['#e0ad78', '#e6b983', '#dca674', '#dfae7d'],
  },
  text: { name: 'theme.villa' },
} as const satisfies Entry<'houses'>
