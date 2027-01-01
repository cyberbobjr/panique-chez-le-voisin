import { joystick } from './joystick.ts'

export type Vector = { x: number; y: number }

const moveKeys = [
  'ArrowRight',
  'ArrowLeft',
  'ArrowUp',
  'ArrowDown',
  'KeyA',
  'KeyD',
  'KeyS',
  'KeyW',
  'ShiftLeft',
  'ShiftRight',
  'Space',
]

export function isMoveKey(code: string) {
  return moveKeys.includes(code)
}

// Keys and the stick add up. Opposite keys cancel.
export function moveIntent(keys: ReadonlySet<string>, stick: Vector): Vector {
  const held = (a: string, b: string) => Number(keys.has(a) || keys.has(b))
  return {
    x: held('ArrowRight', 'KeyD') - held('ArrowLeft', 'KeyA') + stick.x,
    y: held('ArrowDown', 'KeyS') - held('ArrowUp', 'KeyW') + stick.y,
  }
}

// Shift is the discreet walk: a slower pace, capped so diagonals are not faster.
export function walkPace(sneaking: boolean, x: number, y: number) {
  return sneaking ? 0.34 / Math.max(1, Math.hypot(x, y)) : 1
}

export function isSneaking(keys: ReadonlySet<string>) {
  return keys.has('ShiftLeft') || keys.has('ShiftRight')
}

export type InputPorts = {
  zone: HTMLElement
  stick: HTMLElement
  knob: HTMLElement
  action: HTMLElement
  isPlaying: () => boolean
  // A press on the action button (fromPointer) also refreshes the HUD.
  onAction: (fromPointer: boolean) => void
  onEscape: () => void
}

// Turns keyboard, pointer and stick events into a movement intent and action presses.
export function createInput({
  zone,
  stick,
  knob,
  action,
  isPlaying,
  onAction,
  onEscape,
}: InputPorts) {
  const keys = new Set<string>()
  let pointer: number | null = null,
    radius = 30,
    baseX = 0,
    baseY = 0,
    stickX = 0,
    stickY = 0
  function release() {
    if (pointer !== null && zone.hasPointerCapture(pointer))
      zone.releasePointerCapture(pointer)
    pointer = null
    stickX = stickY = 0
    stick.style.transform = knob.style.transform = ''
  }
  function drag(e: PointerEvent) {
    if (pointer !== e.pointerId) return
    const input = joystick(e.clientX - baseX, e.clientY - baseY, radius)
    stickX = input.x
    stickY = input.y
    knob.style.transform =
      'translate(' + stickX * radius + 'px,' + stickY * radius + 'px)'
  }
  zone.onpointerdown = (e) => {
    if (pointer !== null || !isPlaying()) return
    e.preventDefault()
    pointer = e.pointerId
    zone.setPointerCapture(pointer)
    baseX = e.clientX
    baseY = e.clientY
    const r = stick.getBoundingClientRect()
    radius = r.width * 0.28
    const bounds = zone.getBoundingClientRect()
    const centerX = Math.max(
      bounds.left + r.width / 2,
      Math.min(bounds.right - r.width / 2, baseX),
    )
    const centerY = Math.max(
      bounds.top + r.height / 2,
      Math.min(bounds.bottom - r.height / 2, baseY),
    )
    stick.style.transform =
      'translate(' +
      (centerX - r.left - r.width / 2) +
      'px,' +
      (centerY - r.top - r.height / 2) +
      'px)'
  }
  zone.onpointermove = drag
  zone.onpointerup =
    zone.onpointercancel =
    zone.onlostpointercapture =
      (e) => {
        if (pointer === e.pointerId) release()
      }
  window.onresize = release
  document.oncontextmenu = (e) => {
    if (isPlaying()) e.preventDefault()
  }
  action.onpointerdown = (e) => {
    if (!isPlaying()) return
    e.preventDefault()
    onAction(true)
  }
  action.onclick = (e) => {
    if (!e.detail && isPlaying()) onAction(false)
  }
  window.onkeydown = (e) => {
    if (document.querySelector('dialog[open]')) return
    if (e.key === 'Escape' && !e.repeat) {
      onEscape()
      return
    }
    if (!isPlaying() || !isMoveKey(e.code)) return
    e.preventDefault()
    keys.add(e.code)
    if (e.code === 'Space' && !e.repeat) onAction(false)
  }
  window.onkeyup = (e) => keys.delete(e.code)
  return {
    intent(): Vector {
      return moveIntent(keys, { x: stickX, y: stickY })
    },
    sneaking: () => isSneaking(keys),
    clearKeys() {
      keys.clear()
    },
    release,
    // Forgets held keys and the stick, as when a screen changes.
    reset() {
      keys.clear()
      release()
    },
  }
}
