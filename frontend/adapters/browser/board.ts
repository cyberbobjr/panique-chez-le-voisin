import * as T from 'three'
import type { Point, Region, Renderer } from './renderer'
import type { createSprites } from './sprites'

// Two draw calls: the room, then a single batch of textured triangles.
// Sprites, lighting and sight cones share the same atlas and alpha blending.
export function createBoard(
  root: HTMLElement,
  background: HTMLCanvasElement,
  sprites: ReturnType<typeof createSprites>,
  fallback: () => void,
): Renderer {
  const atlas = sprites.atlas
  const { width, height } = background
  const renderer = new T.WebGLRenderer({
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
  })
  renderer.setSize(width, height, false)
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(0, width, height, 0, 0.1, 10)
  camera.position.z = 2
  function texture(canvas: HTMLCanvasElement) {
    const t = new T.CanvasTexture(canvas)
    t.colorSpace = T.SRGBColorSpace
    t.minFilter = t.magFilter = T.LinearFilter
    t.generateMipmaps = false
    return t
  }
  const floor = texture(background),
    sheet = texture(atlas)
  const room = new T.Mesh(
    new T.PlaneGeometry(width, height),
    new T.MeshBasicMaterial({
      map: floor,
      depthTest: false,
      depthWrite: false,
    }),
  )
  room.position.set(width / 2, height / 2, 0)
  scene.add(room)
  const geometry = new T.BufferGeometry()
  // x,y,z,u,v,r,g,b,a. Only upload vertices used by this frame.
  // Up to eight owner cones plus a scanner need 9 × 1,011 vertices.
  // Leave room for 1,200 sprites (rails, trails, signals and bonus items).
  const data = new T.InterleavedBuffer(new Float32Array(16384 * 9), 9).setUsage(
    T.DynamicDrawUsage,
  )
  geometry.setAttribute(
    'position',
    new T.InterleavedBufferAttribute(data, 3, 0),
  )
  geometry.setAttribute('uv', new T.InterleavedBufferAttribute(data, 2, 3))
  geometry.setAttribute('color', new T.InterleavedBufferAttribute(data, 4, 5))
  const material = new T.MeshBasicMaterial({
    map: sheet,
    vertexColors: true,
    transparent: true,
    side: T.DoubleSide,
    depthTest: false,
    depthWrite: false,
  })
  material.forceSinglePass = true
  const batch = new T.Mesh(geometry, material)
  batch.frustumCulled = false
  scene.add(batch)
  let i = 0
  function vertex(x: number, y: number, u: number, v: number, alpha: number) {
    const a = data.array
    a[i++] = x
    a[i++] = height - y
    a[i++] = 0
    a[i++] = u
    a[i++] = v
    a[i++] = 1
    a[i++] = 1
    a[i++] = 1
    a[i++] = alpha
  }
  function quad(
    r: Region,
    x: number,
    y: number,
    w: number,
    h: number,
    alpha: number,
    angle = 0,
  ) {
    const cos = angle ? Math.cos(angle) : 1,
      sin = angle ? Math.sin(angle) : 0
    const dx = (cos * w - sin * h) / 2,
      dy = (sin * w + cos * h) / 2,
      ex = (cos * w + sin * h) / 2,
      ey = (sin * w - cos * h) / 2
    const u = r.x / atlas.width,
      v = 1 - r.y / atlas.height,
      u2 = u + r.w / atlas.width,
      v2 = v - r.h / atlas.height
    vertex(x - dx, y - dy, u, v, alpha)
    vertex(x + ex, y + ey, u2, v, alpha)
    vertex(x - ex, y - ey, u, v2, alpha)
    vertex(x + ex, y + ey, u2, v, alpha)
    vertex(x - ex, y - ey, u, v2, alpha)
    vertex(x + dx, y + dy, u2, v2, alpha)
  }
  function fan(points: Point[], fill: Region, line: Region) {
    const u = (fill.x + 2) / atlas.width,
      v = 1 - (fill.y + 2) / atlas.height
    const lu = (line.x + 2) / atlas.width,
      lv = 1 - (line.y + 2) / atlas.height
    for (let n = 1; n < points.length; n++) {
      const a = points[n],
        b = points[n - 1]
      if (n >= 2) {
        vertex(points[0].x, points[0].y, u, v, 1)
        vertex(a.x, a.y, u, v, 1)
        vertex(b.x, b.y, u, v, 1)
      }
    }
    for (let n = 0; n < points.length; n++) {
      const a = points[n],
        b = points[(n + 1) % points.length]
      const length = Math.hypot(a.x - b.x, a.y - b.y) || 1
      const x = (a.y - b.y) / length,
        y = (b.x - a.x) / length
      vertex(a.x - x, a.y - y, lu, lv, 1)
      vertex(a.x + x, a.y + y, lu, lv, 1)
      vertex(b.x - x, b.y - y, lu, lv, 1)
      vertex(b.x - x, b.y - y, lu, lv, 1)
      vertex(b.x + x, b.y + y, lu, lv, 1)
      vertex(a.x + x, a.y + y, lu, lv, 1)
    }
  }
  function present(changed: boolean, atlasChanged: boolean) {
    if (changed) floor.needsUpdate = true
    if (atlasChanged) sheet.needsUpdate = true
    geometry.setDrawRange(0, i / 9)
    data.clearUpdateRanges()
    data.addUpdateRange(0, i)
    data.needsUpdate = true
    renderer.render(scene, camera)
    i = 0
  }
  const gl = renderer.getContext()
  const ext = gl.getExtension('WEBGL_debug_renderer_info')
  const device = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : ''
  const mode = /swiftshader|llvmpipe|software rasterizer/i.test(device)
    ? 'render.software'
    : 'WebGL 2'
  renderer.domElement.addEventListener('webglcontextlost', fallback, {
    once: true,
  })
  root.replaceChildren(renderer.domElement)
  return {
    mode,
    begin() {},
    stamp(key, x, y, sx = 1, sy = 1, alpha = 1, angle = 0) {
      const r = sprites.frame(key)
      quad(r, x, y, r.w * sx, r.h * sy, alpha, angle)
    },
    cone(points, fill, line) {
      fan(points, sprites.frame(fill), sprites.frame(line))
    },
    present,
  }
}
