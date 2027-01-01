import type { Entry } from '../schema.ts'

export default {
  id: 'soap',
  slot: 1,
  game: {
    effect: 'slip',
    source: 'soap',
    target: 'owner',
    consume: 'perOwner',
    trigger: 'contact',
    repair: 'puddle',
    lifetime: 8,
    use: 'spreadSoap',
    pickup: 'takeSoap',
    inventory: 'soap',
  },
  art: { icon: '🧼', sprite: 'soap' },
  text: { takeSoap: 'action.takeSoap', spreadSoap: 'action.spreadSoap' },
} as const satisfies Entry<'traps'>
