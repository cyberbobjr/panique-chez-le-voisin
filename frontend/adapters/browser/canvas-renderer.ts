import type { Point, Renderer } from './renderer'
import type { createSprites } from './sprites'

// Fallback when WebGL is unavailable or its context is lost.
export function createCanvasRenderer(
  surface: HTMLCanvasElement,
  background: HTMLCanvasElement,
  sprites: ReturnType<typeof createSprites>,
): Renderer {
  const c = surface.getContext('2d')!
  return {
    mode: 'Canvas 2D',
    begin() {
      c.drawImage(background, 0, 0)
    },
    stamp(key, x, y, sx = 1, sy = 1, alpha = 1, angle = 0) {
      const r = sprites.frame(key)
      c.save()
      c.translate(x, y)
      if (angle) c.rotate(angle)
      c.scale(sx, sy)
      c.globalAlpha = alpha
      c.drawImage(
        sprites.atlas,
        r.x,
        r.y,
        r.w,
        r.h,
        -r.w / 2,
        -r.h / 2,
        r.w,
        r.h,
      )
      c.restore()
    },
    cone(points: Point[], fill, line) {
      c.beginPath()
      c.moveTo(points[0].x, points[0].y)
      for (const point of points) c.lineTo(point.x, point.y)
      c.closePath()
      c.fillStyle = fill
      c.fill()
      c.strokeStyle = line
      c.lineWidth = 2
      c.stroke()
    },
    present() {},
  }
}
