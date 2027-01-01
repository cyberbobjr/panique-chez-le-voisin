// The clock and the frame scheduler are injected so the loop runs in Node tests.
export type LoopPorts = {
  clock: () => number
  schedule: (callback: (now: number) => void) => void
}

export type LoopHooks = {
  isPlaying: () => boolean
  step: (now: number, seconds: number) => void
}

// A stalled tab must not advance the game by more than half a second.
export function frameSeconds(last: number, now: number) {
  return Math.min(0.5, (now - last) / 1000)
}

export function createGameLoop(
  { clock, schedule }: LoopPorts,
  { isPlaying, step }: LoopHooks,
) {
  let last = 0
  function frame(now: number) {
    if (isPlaying()) step(now, frameSeconds(last, now))
    last = now
    schedule(frame)
  }
  return {
    start() {
      schedule(frame)
    },
    // Called when a game starts, so the first step does not include the menu time.
    restart() {
      last = clock()
    },
  }
}
