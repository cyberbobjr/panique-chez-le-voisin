// Stable proper names in every locale. There is no public free-text field.
export const animals = [
  'Raton',
  'Panda',
  'Koala',
  'Renard',
  'Lynx',
  'Tigre',
  'Toucan',
  'Castor',
  'Hibou',
  'Manchot',
  'Puma',
  'Lapin',
  'Bison',
  'Dodo',
  'Kiwi',
  'Gecko',
]
export const colors = [
  'Azur',
  'Corail',
  'Mandarine',
  'Indigo',
  'Menthe',
  'Citron',
  'Cerise',
  'Caramel',
  'Prune',
  'Chocolat',
  'Coco',
  'Pistache',
  'Vanille',
  'Miel',
  'Cacao',
  'Framboise',
]
export const avatars = [0, 3, 5, 6, 8, 9, 10]
export type Identity = { alias: string; avatar: number }
export function validAlias(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const [a, c, n] = value.split('-')
  return (
    animals.includes(a) &&
    colors.includes(c) &&
    /^[0-9]{2}$/.test(n) &&
    value === [a, c, n].join('-')
  )
}
export function validIdentity(value: unknown): value is Identity {
  const p = value as Identity
  return (
    !!p &&
    validAlias(p.alias) &&
    avatars.includes(p.avatar) &&
    Object.keys(p).length === 2
  )
}
