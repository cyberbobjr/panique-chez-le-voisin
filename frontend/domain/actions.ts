export const Action = {
  hide: 'action.hide',
  leaveHiding: 'action.leaveHiding',
  goUp: 'action.goUp',
  goDown: 'action.goDown',
  useVent: 'action.useVent',
  feedDog: 'action.feedDog',
  dropPeel: 'action.dropPeel',
  turnOnTv: 'action.turnOnTv',
  setAlarm: 'action.setAlarm',
  closeDoor: 'action.closeDoor',
  wearBox: 'action.wearBox',
  leaveBox: 'action.leaveBox',
  takeSoap: 'action.takeSoap',
  takeToy: 'action.takeToy',
  dropToy: 'action.dropToy',
  spreadSoap: 'action.spreadSoap',
  takeTreasure: 'action.takeTreasure',
  revealPassage: 'action.revealPassage',
  crossPassage: 'action.crossPassage',
  jump: 'action.jump',
} as const

export type ActionId = (typeof Action)[keyof typeof Action]
export type Interaction = ActionId | ''
