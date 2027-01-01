export type Region = { x: number; y: number; w: number; h: number }
export type Point = { x: number; y: number }

// Strategy for drawing one frame. Sprites are addressed by key in the atlas.
export interface Renderer {
  readonly mode: string
  begin(): void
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
  present(roomChanged: boolean, atlasChanged: boolean): void
}
