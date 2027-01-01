// The page is always on one screen. Transitions missing from this table are bugs.
export type ScreenState = 'menu' | 'play' | 'pause' | 'end'

const transitions: Record<ScreenState, readonly ScreenState[]> = {
  menu: ['menu', 'play'],
  play: ['play', 'pause', 'end', 'menu'],
  pause: ['play', 'menu'],
  end: ['play', 'menu'],
}

export function canMove(from: ScreenState, to: ScreenState) {
  return transitions[from].includes(to)
}

export function createScreenMachine(initial: ScreenState = 'menu') {
  let current = initial
  return {
    get state() {
      return current
    },
    // Returns the screen that was left, so callers can react to the change.
    go(next: ScreenState) {
      if (!canMove(current, next))
        throw new Error(`Illegal screen change: ${current} to ${next}`)
      const previous = current
      current = next
      return previous
    },
  }
}
