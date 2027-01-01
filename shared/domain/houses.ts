import { houses } from './catalog.generated.ts'

export const automatic = 6
export const playable = Object.values(houses)
const choices = new Map<number, (typeof playable)[number]>(
  playable.map((h) => [h.choice, h]),
)
export const isHouse = (choice: number) => choices.has(choice)
export const isChoice = (choice: number) =>
  choice === automatic || isHouse(choice)
export function house(choice: number) {
  const entry = choices.get(choice)
  if (!entry) throw Error('Invalid house')
  return entry
}
export const cycle = [...playable].sort((a, b) => a.cycle - b.cycle)
