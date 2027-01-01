import { cameraOffset, framing } from './camera.ts'

type Camera = ReturnType<typeof framing>

// CSS offsets that keep the player in view, as the board stylesheet expects them.
export function trackOffsets(camera: Camera, focus: { x: number; y: number }) {
  const x = cameraOffset(
    camera.board,
    camera.width,
    focus.x * camera.scale,
  )
  const y = cameraOffset(
    15 * camera.scale,
    camera.height,
    focus.y * camera.scale,
  )
  return { shift: -x + 'px', rise: -y + 'px' }
}

export type BoardPorts = {
  view: HTMLElement
  overviewButton: HTMLButtonElement
  frame: Element
  touch: boolean
  // The player's position on the board, or undefined before a game starts.
  focus: () => { x: number; y: number } | undefined
  label: (overview: boolean) => string
}

// Fits the board to the window, follows the player and toggles the full map.
export function createBoardFrame({
  view,
  overviewButton,
  frame,
  touch,
  focus,
  label,
}: BoardPorts) {
  let overview = false,
    frameWidth = 0,
    frameHeight = 0,
    camera = framing(0, 0, touch, false)
  function track() {
    const point = focus()
    if (!point) return
    const offsets = trackOffsets(camera, point)
    view.style.setProperty('--shift', offsets.shift)
    view.style.setProperty('--rise', offsets.rise)
  }
  function fit() {
    camera = framing(frameWidth, frameHeight, touch, overview)
    view.style.width = camera.width + 'px'
    view.style.height = camera.height + 'px'
    view.style.setProperty('--board', camera.board + 'px')
    overviewButton.hidden = !camera.follow
    overviewButton.textContent = label(overview)
    if (focus()) track()
  }
  overviewButton.onclick = () => {
    overview = !overview
    fit()
  }
  new ResizeObserver(([entry]) => {
    frameWidth = entry.contentRect.width
    frameHeight = entry.contentRect.height
    fit()
  }).observe(frame)
  return {
    fit,
    track,
    // Whether the view should pan along with the player right now.
    followsPlayer: () => camera.follow && !overview,
    leaveOverview() {
      overview = false
    },
  }
}
