import { W, H } from '../../../shared/domain/game'
import type { Game } from '../../../shared/domain/game'
import type { Partner } from '../../../shared/domain/duo'
import { brush, S } from './brush'
import { prepare } from './atlas'
import { playerPortrait } from './portraits'
import { paintRoom } from './decor'
import { eventBanner } from './event-banner'
import { createBoard } from './board'
import { createCanvasRenderer } from './canvas-renderer'
import { createSprites } from './sprites'
import type { Point, Renderer } from './renderer'
import type { Paint } from './paint'
import {
  drawEmblems,
  drawEventItems,
  drawNightAndBlackout,
  drawPickups,
  drawTricks,
} from './art-room'
import { drawMechanisms } from './art-mechanisms'
import { drawSightCones } from './art-beams'
import {
  drawDog,
  drawOwners,
  drawOwnerSignals,
  drawTraces,
} from './art-neighbors'
import {
  drawLabel,
  drawMagnet,
  drawPartner,
  drawPlayer,
  drawPulse,
} from './art-player'

export { preview, portrait } from './portraits'

function layer(w = W * S, h = H * S) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas
}

// Each instance owns its canvases, sprite atlas and renderer. Nothing is created at import.
export function createArt() {
  const surface = layer(),
    background = layer(),
    atlas = layer(1024, 2048)
  const sprites = createSprites(atlas)
  const atlasContext = atlas.getContext('2d')!
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const banner = eventBanner()
  const canvasRenderer = createCanvasRenderer(surface, background, sprites)
  let renderer: Renderer = canvasRenderer
  const paint: Paint = {
    stamp: (key, x, y, sx, sy, alpha, angle) =>
      renderer.stamp(key, x, y, sx, sy, alpha, angle),
    cone: (points, fill, line) => renderer.cone(points, fill, line),
    bake: sprites.bake,
    text: brush(atlasContext).text,
    reduce,
    rays: Array.from({ length: 113 }, (): Point => ({ x: 0, y: 0 })),
  }
  let cached: Game['floor'] | undefined
  let version = ''

  function resetSprites() {
    // Reclaim localized label slots when switching languages.
    sprites.clear()
    prepare(atlasContext, sprites.bake)
  }

  function mount(root: HTMLElement) {
    function fallback() {
      renderer = canvasRenderer
      root.replaceChildren(surface)
    }
    resetSprites()
    try {
      renderer = createBoard(root, background, sprites, fallback)
    } catch (error) {
      console.warn('WebGL indisponible', error)
      fallback()
    }
  }

  function draw(g: Game, partner?: Partner, seat = 0, captured = false) {
    const f = g.floor
    const next = [
      g.theme,
      f.key,
      f.banana,
      f.unlocked,
      f.webs.size,
      ...f.peels,
    ].join(',')
    const changed = cached !== f || version !== next
    if (changed) {
      paintRoom(background.getContext('2d')!, g)
      cached = f
      version = next
    }
    playerPortrait(g)
    const t = reduce.matches ? 0 : g.elapsed
    banner(g.calendar)
    renderer.begin()
    const px = Math.round(g.focus.x * S),
      py = Math.round(g.focus.y * S)
    drawEmblems(paint, g, t)
    drawMechanisms(paint, g, t)
    drawEventItems(paint, g, t)
    drawPickups(paint, g, t)
    drawTricks(paint, g)
    drawNightAndBlackout(paint, g, px, py)
    drawSightCones(paint, g)
    drawTraces(paint, g)
    drawDog(paint, g, 'body')
    drawOwners(paint, g)
    drawPulse(paint, g, px, py)
    drawMagnet(paint, g, px, py)
    drawPlayer(paint, g, px, py, t)
    if (partner)
      drawPartner(paint, g, partner, seat, captured, px, py, t)
    drawLabel(paint, g, px, py)
    drawDog(paint, g, 'signal')
    drawOwnerSignals(paint, g)
    renderer.present(changed, sprites.takeDirty())
  }

  return {
    mount,
    draw,
    resetSprites,
    renderMode: () => renderer.mode,
  }
}

export type Art = ReturnType<typeof createArt>

// Default instance for the page and the browser fixtures, created on first use.
let current: Art | undefined
const art = () => (current ??= createArt())

export function mount(root: HTMLElement) {
  art().mount(root)
}
export function draw(g: Game, partner?: Partner, seat = 0, captured = false) {
  art().draw(g, partner, seat, captured)
}
export function renderMode() {
  return art().renderMode()
}
export function resetSprites() {
  art().resetSprites()
}
