import type { Region } from './renderer'

// Packs baked sprites into the atlas canvas, left to right, row by row.
export function createSprites(atlas: HTMLCanvasElement) {
  const frames = new Map<string, Region>()
  let left = 2,
    top = 2,
    row = 0,
    dirty = false
  function bake(key: string, w: number, h: number, paint: () => void) {
    if (frames.has(key)) return
    if (left + w + 2 > atlas.width) {
      left = 2
      top += row + 4
      row = 0
    }
    if (top + h > atlas.height) throw Error('Atlas plein')
    const c = atlas.getContext('2d')!
    c.save()
    c.translate(left + w / 2, top + h / 2)
    paint()
    c.restore()
    frames.set(key, { x: left, y: top, w, h })
    row = Math.max(row, h)
    left += w + 4
    dirty = true
  }
  function frame(key: string) {
    return frames.get(key)!
  }
  // Reclaim localized label slots when switching languages.
  function clear() {
    frames.clear()
    atlas.getContext('2d')!.clearRect(0, 0, atlas.width, atlas.height)
    left = top = 2
    row = 0
  }
  function takeDirty() {
    const changed = dirty
    dirty = false
    return changed
  }
  return { atlas, bake, frame, clear, takeDirty }
}
