// Codes are saved in floors and sent over the network: never renumber them.
// Wide furniture stores its second cell as the negated code.
export const Tile = {
  empty: 0,
  wall: 1,
  plant: 2,
  shelf: 3,
  stove: 4,
  bed: 5,
  sofa: 6,
  wardrobe: 7,
  bath: 8,
  desk: 9,
  table: 10,
  lamp: 11,
  sink: 12,
  fridge: 13,
  tv: 14,
  counter: 15,
  toilet: 16,
  cabinet: 17,
} as const
export type Tile = (typeof Tile)[keyof typeof Tile]

export const RoomKind = {
  hall: 2,
  library: 3,
  kitchen: 4,
  bedroom: 5,
  lounge: 6,
  closet: 7,
  bathroom: 8,
  study: 9,
  dining: 10,
} as const
export type RoomKind = (typeof RoomKind)[keyof typeof RoomKind]
