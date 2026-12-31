// The board is 27 × 15 cells. Keep a readable cell size and never pan beyond its edges.
export function framing(
  width: number,
  height: number,
  touch: boolean,
  overview: boolean,
) {
  const fit = Math.min(width / 27, height / 15)
  const ideal = touch ? 36 : 28
  const zoom = Math.max(fit, Math.min(ideal, fit * 1.95))
  const follow = zoom > fit * 1.14
  const scale = follow && !overview ? zoom : fit
  const board = 27 * scale
  return {
    scale,
    board,
    follow,
    width: Math.min(width, board),
    height: Math.min(height, 15 * scale),
  }
}
export function cameraOffset(size: number, frame: number, position: number) {
  return Math.max(0, Math.min(size - frame, position - frame / 2))
}
