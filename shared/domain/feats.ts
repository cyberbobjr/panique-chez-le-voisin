// Features found in a house, counted for the daily goals and milestones.
export function newFeats() {
  return { hides: 0, escapes: 0, traps: 0, tricks: 0, treasures: 0, mission: 0 }
}
export type Feats = ReturnType<typeof newFeats>
