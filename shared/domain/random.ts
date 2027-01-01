// Linear congruential generator shared by the house, events, placement and mischief.
export function nextState(state: number) {
  return (Math.imul(state, 1664525) + 1013904223) >>> 0
}

export function scale(state: number, n: number) {
  return Math.floor((state / 4294967296) * n)
}

export function randomStream(state: number) {
  return (n: number) => {
    state = nextState(state)
    return scale(state, n)
  }
}
