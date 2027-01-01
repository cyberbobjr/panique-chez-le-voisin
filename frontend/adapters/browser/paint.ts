import type { Point } from './renderer'

// What the layer functions need to paint one frame.
export type Paint = {
  stamp(
    key: string,
    x: number,
    y: number,
    sx?: number,
    sy?: number,
    alpha?: number,
    angle?: number,
  ): void
  cone(points: Point[], fill: string, line: string): void
  bake(key: string, w: number, h: number, paint: () => void): void
  text(s: string, x: number, y: number, size?: number): void
  reduce: MediaQueryList
  rays: Point[]
}
