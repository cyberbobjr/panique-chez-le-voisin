import type { Entry } from '../schema.ts'

export default {
  id: 'robots',
  slot: 1,
  game: {
    choice: 1,
    weight: 1,
    cycle: 1,
    sleepDog: false,
    recipe: ['gate', ['belt'], 'sensor'],
    powers: ['disguise', 'clock'],
    web: false,
    extras: 4,
  },
  art: {
    wall: '#433460',
    emblem: 'robot',
    paint: '#8664c4',
    style: 'metal',
    badge: 'house',
    displays: ['robot', 'blocks', 'robot'],
    color: '#626598',
    planks: ['#9071a8', '#a589b8', '#977bad', '#9c7ab1'],
  },
  text: { name: 'theme.robots' },
} as const satisfies Entry<'houses'>
