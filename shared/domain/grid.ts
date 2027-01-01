import { Tile } from './tiles.ts'

export const W = 27,
  H = 15,
  start = 13 * W + 13
export const cell = (x: number, y: number) => Math.floor(y) * W + Math.floor(x)
export const pos = (n: number) => ({
  x: (n % W) + 0.5,
  y: Math.floor(n / W) + 0.5,
})
export type Point = ReturnType<typeof pos>
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
export const at = (p: Point) => cell(p.x, p.y)
export const neighbors = [1, -1, W, -W]
// Furniture that can hide the player.
const hidingTiles: number[] = [
  Tile.bed,
  Tile.sofa,
  Tile.wardrobe,
  Tile.sink,
  Tile.toilet,
]
export const isHidingTile = (code: number) =>
  hidingTiles.includes(Math.abs(code))
export function paths(tiles: number[], to: number) {
  const queue = [to],
    prev = new Int16Array(W * H).fill(-1)
  prev[to] = to
  for (const n of queue)
    for (const d of neighbors) {
      const m = n + d
      if (tiles[m] === 0 && prev[m] === -1) {
        prev[m] = n
        queue.push(m)
      }
    }
  return prev
}
