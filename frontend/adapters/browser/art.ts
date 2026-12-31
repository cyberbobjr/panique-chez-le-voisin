import type { Partner } from '../../domain/duo'
import { animals, costumes } from '../../domain/profile'
import { t as translate } from './i18n'
import { createBoard, type Region, type Point } from './board'
import { Game, W, H, pos } from '../../domain/game'
import { powerIds } from '../../domain/supplies'
import { powerIcon } from './power-icons'
import { kinds, timing, type Kind } from '../../domain/neighbors'
import { asleep, behavior } from '../../domain/behavior'
import { neighborSprite, sign, signNames, sleepingDog, paw } from './neighbor-art'
import { makeStamps, paintMotif, themedFloor, themedFurniture, emblems } from './house-art'
import { eventBanner } from './event-banner'
import { sensorRange, sensorBeam, trainCars, sheltered } from '../../domain/mechanics'
import type { Mechanism } from '../../domain/placement'
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const banner = eventBanner()
const S = 40
function layer(w = W * S, h = H * S) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas
}
const surface = layer(),
  background = layer(),
  atlas = layer(1024, 2048)
let c = surface.getContext('2d')!
let gpu: ReturnType<typeof createBoard> | undefined
export function renderMode() {
  return gpu?.mode ?? 'Canvas 2D'
}
export function mount(root: HTMLElement) {
  function fallback() {
    gpu = undefined
    root.replaceChildren(surface)
  }
  resetSprites()
  try {
    gpu = createBoard(root, background, atlas, fallback)
  } catch (error) {
    console.warn('WebGL indisponible', error)
    fallback()
  }
}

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
  const old = c
  c = atlas.getContext('2d')!
  c.save()
  c.translate(left + w / 2, top + h / 2)
  paint()
  c.restore()
  c = old
  frames.set(key, { x: left, y: top, w, h })
  row = Math.max(row, h)
  left += w + 4
  dirty = true
}
function stamp(key: string, x: number, y: number, sx = 1, sy = 1, alpha = 1, angle = 0) {
  const r = frames.get(key)!
  if (gpu) {
    gpu.stamp(r, x, y, r.w * sx, r.h * sy, alpha, angle)
    return
  }
  c.save()
  c.translate(x, y)
  if (angle) c.rotate(angle)
  c.scale(sx, sy)
  c.globalAlpha = alpha
  c.drawImage(atlas, r.x, r.y, r.w, r.h, -r.w / 2, -r.h / 2, r.w, r.h)
  c.restore()
}
function box(x: number, y: number, w: number, h: number, color: string) {
  c.fillStyle = color
  c.fillRect(x, y, w, h)
}
function dot(x: number, y: number, r: number, color: string) {
  c.fillStyle = color
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.fill()
}
const ink = '#201a32'
function panel(x: number, y: number, w: number, h: number, color: string) {
  box(x + 2, y + 4, w, h, '#25163644')
  box(x, y, w, h, ink)
  box(x + 2, y + 2, w - 4, h - 4, color)
  box(x + 3, y + 2, w - 6, 3, '#ffffff4d')
  box(x + 3, y + h - 6, w - 6, 4, '#20072133')
}
function text(s: string, x: number, y: number, size = 24) {
  c.font = '900 ' + size + 'px system-ui'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.lineWidth = 5
  c.lineJoin = 'round'
  c.strokeStyle = ink
  c.strokeText(s, x, y)
  c.fillStyle = '#ffed84'
  c.fillText(s, x, y)
}
function furniture(kind: number) {
  switch (kind) {
    case 2:
      dot(0, 0, 20, '#234337')
      for (let i = 0; i < 8; i++)
        dot(
          Math.sin(i * 2.35) * 10,
          Math.cos(i * 2.35) * 10,
          9,
          ['#467348', '#76a444', '#a5c958'][i % 3],
        )
      dot(0, 0, 6, '#ecdb69')
      break
    case 3:
      panel(-20, -20, 40, 40, '#935434')
      for (let i = 0; i < 5; i++)
        box(
          -15 + 6 * i,
          -13,
          5,
          21 + (i % 3) * 3,
          ['#e7b958', '#a64542', '#61adb4'][i % 3],
        )
      break
    case 4:
      panel(-20, -20, 40, 40, '#e7ddd0')
      for (const x of [-9, 9])
        for (const y of [-9, 9]) {
          dot(x, y, 7, ink)
          dot(x, y, 4, '#665566')
        }
      break
    case 5:
      panel(-20, -20, 80, 40, '#945844')
      panel(-16, -16, 72, 32, '#eee4c6')
      panel(-14, -14, 18, 28, '#fff7e2')
      panel(6, -16, 50, 32, '#638ad0')
      box(10, -14, 4, 28, '#aad4ff')
      break
    case 6:
      panel(-20, -20, 80, 40, '#9b393e')
      for (let x = -12; x < 50; x += 32) panel(x, -9, 32, 25, '#db685a')
      for (const x of [-20, 50]) panel(x, -16, 11, 34, '#bd4f46')
      break
    case 7:
      panel(-20, -20, 80, 40, '#83402f')
      for (const x of [-17, 20]) {
        panel(x, -17, 37, 34, '#b7673c')
        dot(x + 18, 0, 4, '#ffd56d')
      }
      break
    case 8:
      panel(-20, -20, 80, 40, '#eee7ce')
      panel(-12, -16, 46, 32, '#85c5c6')
      dot(39, 7, 6, '#f9ffff')
      dot(44, -5, 9, 'white')
      dot(50, 5, 5, '#cce8fa')
      break
    case 11: // lamp
      panel(-18, -18, 36, 36, '#aa6545')
      dot(0, 0, 14, '#754239')
      dot(0, 0, 12, '#ffc056')
      dot(0, 0, 8, '#fff6bb')
      break
    case 12: // sink
      panel(-20, -20, 40, 40, '#eee8d7')
      panel(-14, -10, 28, 24, '#95c5cf')
      dot(0, 5, 3, '#507488')
      box(-3, -16, 6, 12, '#607784')
      box(-2, -15, 3, 10, '#edfaff')
      break
    case 13: // fridge
      panel(-20, -20, 40, 40, '#b3c9ce')
      box(-18, 10, 36, 3, '#586074')
      box(-12, 13, 16, 3, 'white')
      box(3, -9, 10, 13, '#fff2a1')
      dot(8, -9, 3, '#e25346')
      break
    case 14: // TV
      panel(-20, -20, 80, 40, '#955239')
      panel(-16, -11, 72, 21, '#2b405b')
      box(-10, -7, 34, 3, '#6885a4')
      dot(49, 4, 2, '#90efc3')
      break
    case 15: // counter
      panel(-20, -20, 40, 40, '#c27d48')
      panel(-15, -12, 30, 22, '#ecc279')
      dot(0, 0, 7, '#c83b37')
      dot(4, -6, 4, '#649746')
      break
    case 16: // toilet
      panel(-15, -19, 30, 14, '#c7dce4')
      dot(0, 4, 15, ink)
      dot(0, 4, 13, '#f9ffff')
      dot(0, 4, 8, '#90b8cd')
      break
    case 17:
      panel(-19, -18, 38, 36, '#306477')
      panel(-13, -12, 26, 26, '#62a2a3')
      for (const x of [-19, 11]) panel(x, -14, 8, 30, '#468586')
      break
    case 10:
      for (const x of [-20, 40]) panel(x, -15, 20, 30, '#71452c')
      panel(-10, -20, 60, 40, '#a36037')
      box(-6, -15, 52, 30, '#f4dfb4')
      for (const x of [3, 37]) {
        dot(x, 0, 8, '#cbbcac')
        dot(x, 0, 6, '#fffaf1')
      }
      dot(20, 0, 8, '#754239')
      dot(16, -3, 5, '#ffb626')
      dot(22, 2, 5, '#cf4439')
      break
    case 9:
      panel(-20, -20, 80, 40, '#a2623f')
      box(-14, -14, 68, 28, '#d89759')
      panel(-9, -12, 28, 21, '#e8dcc3')
      box(4, -10, 2, 16, '#a36855')
      dot(40, 2, 9, '#583530')
      dot(40, 2, 6, '#e2cb87')
      break
  }
}
function decorate(g: Game) {
  const wall = g.secret
    ? '#47336a'
    : ['#4e4656', '#433460', '#5a627b', '#145682', '#853d4c', '#255572'][g.theme]
  const planks = g.secret
    ? ['#efc477', '#eab463', '#ffdb95', '#f1b85e']
    : [
        ['#e0ad78', '#e6b983', '#dca674', '#dfae7d'],
        ['#9071a8', '#a589b8', '#977bad', '#9c7ab1'],
        ['#b2b9cb', '#a3acbe', '#bdc8d6', '#a2adbf'],
        ['#63c7cc', '#74d5d9', '#69cbd7', '#80d9dd'],
      ][g.theme]
  const { tiles, rooms, up, down } = g.floor
  c = background.getContext('2d')!
  for (let n = 0; n < tiles.length; n++) {
    const x = (n % W) * S,
      y = Math.floor(n / W) * S,
      kind = rooms[n]
    if (!g.secret && g.theme !== 0 && g.theme !== 2) {
      themedFloor(c, g.theme, x, y, n)
    } else if (!g.secret && (kind === 4 || kind === 8)) {
      box(x, y, S, S, '#978f88')
      for (let i = 0; i < 4; i++)
        box(
          x + (i % 2) * 20,
          y + Math.floor(i / 2) * 20,
          19,
          19,
          i % 3 ? '#dfdbcd' : '#b7c8c0',
        )
    } else {
      box(x, y, S, S, '#ac7752')
      if (g.theme === 2) {
        for (const y0 of [0, 20]) {
          box(x, y + y0, 40, 20, '#79819a')
          box(x + 1, y + y0 + 1, 38, 18, planks[(n + y0 / 20) % 4])
          box(x + 3, y + y0 + 2, 33, 2, '#d7dbe4')
        }
      } else
        for (let i = 0; i < 4; i++) {
          box(x, y + i * 10, 40, 9, planks[(i + n * 3) % 4])
          box(x + ((n * 17 + i * 13) % 31), y + i * 10 + 4, 9, 1, '#a359302c')
          box(x + (i % 2) * 20, y + i * 10, 1, 9, '#ab754462')
        }
    }
    if (!g.secret && g.theme < 4 && (kind === 5 || kind === 6 || kind === 9)) {
      const thread = kind === 6 ? '#9e494f' : kind === 9 ? '#327477' : '#536a91'
      if (
        rooms[n - 1] === kind &&
        rooms[n + 1] === kind &&
        rooms[n - W] === kind &&
        rooms[n + W] === kind
      ) {
        box(x, y, 40, 40, thread)
        for (let i = 0; i < 4; i++) {
          box(
            x + 6 + 24 * (i % 2),
            y + 6 + 24 * Math.floor(i / 2),
            3,
            3,
            '#ffecbc88',
          )
        }
        for (const d of [1, -1, W, -W])
          if (rooms[n + 2 * d] !== kind) {
            const horizontal = Math.abs(d) === W
            box(
              x + (horizontal ? 0 : d > 0 ? 34 : 3),
              y + (!horizontal ? 0 : d > 0 ? 34 : 3),
              horizontal ? 40 : 3,
              horizontal ? 3 : 40,
              '#ffdb98',
            )
          }
      }
    }
    if (tiles[n - 1] === 1) box(x, y, 6, S, '#381c2538')
    if (tiles[n - W] === 1) box(x, y, 40, 8, '#381c2538')
  }
  for (let n = 0; n < tiles.length; n++) {
    const v = tiles[n],
      x = (n % W) * S,
      y = Math.floor(n / W) * S
    if (v === 1) {
      box(x, y, S, S, '#262035')
      box(x + 4, y + 3, 32, 31, wall)
      if (tiles[n + 1] === 1) box(x + 34, y + 3, 12, 31, wall)
      if (tiles[n + W] === 1) box(x + 4, y + 32, 32, 14, wall)
      if (n < W || n >= W * (H - 1)) {
        if ((n % W) % 6 === 3) {
          panel(x + 2, y + 10, 36, 19, '#88bdcf')
          box(x + 18, y + 11, 4, 17, ink)
        }
      }
    }
    if (
      v === 1 &&
      n >= W &&
      n < W * (H - 1) &&
      tiles[n - 1] === 1 &&
      tiles[n + 1] === 1 &&
      n % 4 === 0
    ) {
      const light = c.createRadialGradient(
        x + 20,
        y + 26,
        6,
        x + 20,
        y + 26,
        70,
      )
      light.addColorStop(0, '#ffd56880')
      light.addColorStop(1, '#ff992200')
      c.fillStyle = light
      c.fillRect(x - 50, y - 44, 140, 140)
      panel(x + 11, y + 10, 18, 19, '#cf7636')
      box(x + 14, y + 14, 12, 10, '#fff6b8')
    }
    if (v === 1 && g.theme >= 4) {
      for (let i = 0; i < 4; i++) {
        const color = g.theme === 4 ? (i % 2 ? '#f88a8e' : '#ffebc5')
          : ['#f86469', '#44aedd', '#efbe57', '#53bc99'][i]
        box(x + 5 + i * 8, y + 4, 7, g.theme === 4 ? 7 + (i % 2) * 3 : 7, color)
        box(x + 6 + i * 8, y + 5, 4, 2, '#fff9dd99')
      }
    }
    if (v === 1 && g.theme === 3 && tiles[n + 1] === 1) {
      for (const [dx, dy, r] of [
        [8, 11, 5],
        [19, 5, 3],
        [32, 16, 4],
      ]) {
        dot(x + dx, y + dy, r, '#9deaff')
        dot(x + dx, y + dy, r - 1, '#308fbb')
        box(x + dx - 2, y + dy - 2, 2, 2, 'white')
      }
    }
    if (
      v === 1 &&
      n >= W &&
      n < W * (H - 1) &&
      tiles[n - W] === 1 &&
      tiles[n + W] === 1 &&
      Math.floor(n / W) % 4 === 2
    ) {
      if (g.theme === 2) {
        panel(x + 9, y + 1, 22, 33, '#98283f')
        for (const dx of [13, 19, 25]) box(x + dx, y + 10, 3, 6, '#ffcb47')
        box(x + 13, y + 16, 15, 5, '#ffcb47')
      }
      if (g.theme === 1) {
        panel(x + 7, y + 7, 26, 22, '#9ee1f8')
        box(x + 19, y + 3, 2, 5, ink)
        dot(x + 20, y + 3, 3, '#ffc237')
        for (const a of [13, 23]) box(x + a, y + 13, 4, 5, ink)
        box(x + 16, y + 21, 8, 2, ink)
      }
    }
    if (v > 1) {
      c.save()
      c.translate(x + 20, y + 20)
      if (!themedFurniture(c, g.theme, v, n)) {
        if (tiles[n + W] === 1 && v !== 10) c.scale(1, -1)
        if (v === 5 && tiles[n + 2] === 1) {
          c.translate(40, 0)
          c.scale(-1, 1)
        }
        furniture(v)
      }
      c.restore()
    }
  }
  if (g.z === 0) {
    // Entrance mat and threshold at the player's starting point.
    const x = 13 * S,
      y = 13 * S
    panel(x - 10, y + 6, 60, 31, '#af7345')
    for (let i = 0; i < 6; i++) box(x - 3 + i * 8, y + 12, 3, 16, '#814531')
    panel(x - 14, y + S + 3, 68, 31, '#794633')
    box(x - 8, y + S + 9, 56, 8, '#b77943')
    dot(x + 42, y + S + 25, 4, '#ffe085')
  }
  for (const [n, isUp] of [
    [up, true],
    [down, false],
  ] as const) {
    if (isUp ? g.z === g.difficulty : g.z === 0) continue
    const { x, y } = pos(n)
    c.save()
    c.translate(x * S, y * S)
    panel(-20, -20, 40, 40, '#4d3025')
    for (let i = -16; i <= 15; i += 7) box(-16, i, 32, 5, '#cf8d51')
    text(isUp ? '↑' : '↓', 0, 0, 30)
    c.restore()
  }
  c = surface.getContext('2d')!
}
const raccoon = [
  ' kk         kk ',
  ' kpk       kpk ',
  ' kppkkkkkkkppk ',
  ' kgggggggggggk ',
  'kgggwwgggwwgggk',
  'kgwwwwgggwwwwgk',
  'kwkkkkkwkkkkkwk',
  'kkkwkkkwkkkwkkk',
  ' kkwwkkwkkwwkk ',
  '  kkwwkkkwwkk  ',
  '   kwwwwwwwk   ',
  '    kkkkkkk    ',
]
// Mirror eight pixels around the nose. Longer ears extend above the common eye line.
function mirror(...rows: string[]) {
  return rows.map((row) => row + [...row.slice(0, 7)].reverse().join(''))
}
const faces = [
  raccoon,
  mirror(
    // souris
    '  kkk   ',
    ' klllk  ',
    'klppplkk',
    'klppklll',
    'klpkllll',
    ' kkllell',
    '  kllkkl',
    '  kllekl',
    '  klpkkw',
    'kkklwwpp',
    '   kwwwk',
    '  k kwww',
    '     kkk',
  ),
  mirror(
    // singe
    '      kk',
    '    kkco',
    '   kcooo',
    '  koosso',
    ' kkoosss',
    'kskossss',
    'kskskkss',
    'ksksekss',
    ' kkokkss',
    '  kpswbw',
    '   kwbww',
    '   kwwbb',
    '     kkk',
  ),
  mirror(
    // renard
    ' kk     ',
    ' krk    ',
    ' krwk kk',
    ' krwrkrr',
    ' krrrraa',
    '  kraaaa',
    ' kraakka',
    ' kraaeka',
    'kwwaakkr',
    ' kwwwwrk',
    '  kwwwwk',
    '    kwww',
    '     kkk',
  ),
  mirror(
    // lapin
    '  kk    ',
    ' kwek   ',
    ' kwpk   ',
    ' kwpwk  ',
    ' kwpwk  ',
    ' kwpwkkk',
    '  kwwwww',
    '  kweeee',
    ' kweeeee',
    ' kwekkee',
    ' kweekee',
    ' kwpkkew',
    '  kwwwpp',
    '  kwwwwk',
    '   kwwke',
    '    kkkk',
  ),
  mirror(
    // panda
    '  kkk   ',
    ' kdddk  ',
    'kddddkkk',
    'kddkkeee',
    ' kkeeeee',
    ' keekkke',
    ' kekddke',
    'kekdekke',
    'kwkdkkee',
    'kwppwwkk',
    ' kwwwwwk',
    '  kwwwww',
    '   kkkkk',
  ),
]
const tails = ['tail', 'mouse', 'monkey', 'fox', 'puff', 'panda']
const neighbor = [
  '    kkkkkkk    ',
  '  kkbbbbbbbkk  ',
  ' kbbbooooobbbk ',
  ' kbooosssssoobk',
  ' kbsbbsssbbbsbk',
  ' kswwkssskwwsk ',
  ' ksssksssksssk ',
  '  kssspppsssk  ',
  '  ksbbbbbbbsk  ',
  '   ksswwwssk   ',
  '    kkkkkkk    ',
]
const secondOwner = [
  '     kkkkk     ',
  '   kkgggggkk   ',
  '  kgggwwwgggk  ',
  ' kggwwgggggggk ',
  ' kgwsssssssggk ',
  ' kgkkkkkkkkkgk ',
  ' kgkwkwskwkwgk ',
  '  kskkspkkssk  ',
  '  kpssssssspk  ',
  '   ksspppssk   ',
  '    kkkkkkk    ',
]
const palette: Record<string, string> = {
  k: '#211832',
  p: '#f38e86',
  g: '#867595',
  w: '#fff4da',
  b: '#67362e',
  s: '#ffbc86',
  o: '#a05839',
  l: '#b5b4e8',
  e: '#ffffff',
  r: '#e65c20',
  a: '#ffa338',
  d: '#443755',
  c: '#cc7744',
}
function sprite(rows: string[], x: number, y: number) {
  rows.forEach((row, j) =>
    [...row].forEach((v, i) => {
      if (v !== ' ') box(x + i * 3 - 22, y + j * 3 - 18, 3, 3, palette[v])
    }),
  )
}
function costume(id: number, x: number, y: number) {
  c.save()
  c.translate(x, y)
  if (id === 1) {
    panel(-21, -17, 42, 10, '#ed3d54')
    box(-25, -14, 8, 7, '#ad1234')
    box(-28, -10, 6, 6, '#ed3d54')
    box(-3, -14, 6, 4, '#ffe074')
  } else if (id === 2) {
    panel(-16, -16, 32, 10, '#ffc237')
    for (const x of [-14, -3, 8]) {
      box(x, -21, 6, 10, '#ffd85c')
      box(x + 1, -21, 4, 4, '#ea5470')
    }
    box(-2, -14, 5, 5, '#38d9eb')
  } else if (id === 3) {
    panel(-16, -20, 32, 12, '#1974ce')
    box(-11, -23, 22, 6, '#389bff')
    box(-3, -25, 6, 3, '#ffbd32')
    box(-4, -19, 8, 7, '#ffe16a')
    panel(-12, -12, 34, 6, '#53c8ff')
  } else if (id === 4) {
    panel(-19, -20, 38, 13, '#ff872a')
    box(-13, -24, 26, 6, '#ffab3d')
    box(-3, -24, 6, 15, '#fff0bd')
    for (const dx of [-16, 2]) {
      panel(dx, -18, 14, 10, '#23527c')
      box(dx + 3, -16, 7, 4, '#73eaff')
      box(dx + 4, -16, 3, 3, 'white')
    }
    for (const dx of [-21, 15]) panel(dx, -11, 6, 12, '#ffaf34')
  } else if (id === 5) {
    // Chef's toque
    panel(-14, -21, 28, 13, '#c7e4ff')
    for (const dx of [-12, 0, 12]) {
      dot(dx, dx === 0 ? -23 : -20, 10, ink)
    }
    for (const dx of [-12, 0, 12]) dot(dx, dx === 0 ? -23 : -20, 8, '#fffdf5')
    box(-11, -17, 22, 6, '#fffdf5')
    for (const dx of [-7, 0, 7]) box(dx, -17, 2, 6, '#afd3ee')
    panel(-15, -12, 30, 6, '#ff584e')
  } else if (id === 6) {
    panel(-20, -19, 40, 11, '#58d65f')
    for (const dx of [-11, 11]) {
      dot(dx, -21, 10, ink)
      dot(dx, -21, 8, '#95ed5f')
      dot(dx, -21, 6, '#ffffdf')
      dot(dx + 1, -20, 3, ink)
    }
    box(-6, -14, 12, 2, ink)
    box(-17, -13, 5, 3, '#ff9ea9')
    box(12, -13, 5, 3, '#ff9ea9')
  } else if (id === 7) {
    panel(-15, -24, 30, 15, '#d7984f')
    box(-10, -25, 19, 6, '#ffda82')
    box(-13, -17, 26, 6, '#85502d')
    panel(-23, -13, 46, 7, '#ffca65')
    panel(4, -19, 9, 8, '#5ae0a6')
  } else if (id === 8) {
    panel(-16, -23, 32, 8, '#ad79ff')
    for (const dx of [-22, 13]) {
      box(dx + 2, -19, 6, 14, '#7544ce')
      panel(dx, -10, 10, 20, '#673ac9')
      box(dx + 2, -6, 6, 10, '#45e6fa')
      box(dx + 4, -3, 2, 4, '#fff6a6')
    }
    for (let i = 0; i < 5; i++)
      box(
        i * 5 - 11,
        -13 - [2, 6, 3, 5, 1][i],
        3,
        [2, 6, 3, 5, 1][i] + 2,
        i % 2 ? '#ff7ac4' : '#63ffff',
      )
  } else if (id === 9) {
    for (const dx of [-14, 0, 14]) {
      const y = dx === 0 ? -30 : -26
      for (let j = 0; j < 4; j++)
        box(dx - 2 - j, y + j * 3, 4 + 2 * j, 4, '#ff9b2b')
    }
    panel(-19, -20, 38, 12, '#0eb790')
    box(-13, -18, 26, 4, '#58efb9')
    for (const dx of [-14, -6, 3, 11]) box(dx, -10, 4, 5, '#fffbd9')
    for (const dx of [-11, 9]) box(dx, -16, 3, 3, ink)
  } else if (id === 10) {
    panel(-18, -24, 36, 13, '#f3fcff')
    box(-11, -26, 22, 5, '#fff')
    panel(-15, -18, 30, 10, '#299ccb')
    box(-11, -16, 12, 3, '#abfaff')
    box(5, -16, 4, 3, '#fff')
    for (const dx of [-23, 15]) {
      panel(dx, -12, 9, 23, '#d2e8ff')
      box(dx + 2, -6, 5, 9, '#ff8140')
    }
    panel(-16, 11, 32, 8, '#c7dcff')
    box(-6, 13, 12, 3, '#2082ba')
  }
  c.restore()
}
function character(animal: number, id: number, x: number, y: number) {
  const face = faces[animal] ?? raccoon
  sprite(face, x, y - (face.length - raccoon.length) * 3)
  costume(id, x, y)
}
export function preview(canvas: HTMLCanvasElement, id: number, animal = 0) {
  const old = c
  c = canvas.getContext('2d')!
  c.clearRect(0, 0, 72, 64)
  character(animal, id, 36, 38)
  c = old
}
function objects(g: Game) {
  const f = g.floor
  const put = (n: number, paint: () => void) => {
    if (n < 0) return
    const p = pos(n)
    c.save()
    c.translate(p.x * S, p.y * S)
    paint()
    c.restore()
  }
  for (const n of f.webs)
    put(n, () => {
      c.lineWidth = 2
      c.strokeStyle = '#fffef4'
      c.shadowColor = '#432e52'
      c.shadowBlur = 3
      for (let i = 0; i < 8; i++) {
        c.rotate(Math.PI / 4)
        c.beginPath()
        c.moveTo(0, 0)
        c.lineTo(0, 20)
        c.stroke()
        for (const r of [7, 14]) {
          c.beginPath()
          c.moveTo(0, r)
          c.lineTo(0.707 * r, 0.707 * r)
          c.stroke()
        }
      }
    })
  for (const n of f.vents)
    put(n, () => {
      panel(-18, -17, 36, 34, '#11748b')
      for (let i = -11; i < 14; i += 6) box(-13, i, 26, 3, '#77ffee')
      dot(0, 0, 8, '#0e3952')
      text('↔', 0, 0, 15)
    })
  put(f.chest, () => {
    panel(-18, -12, 36, 28, '#a04f2b')
    panel(-18, f.unlocked ? -20 : -14, 36, 13, '#df8a32')
    if (f.unlocked) box(-14, -7, 28, 12, ink)
    else {
      for (const x of [-13, 9]) box(x, -11, 5, 24, '#ffda57')
      panel(-6, -5, 12, 12, '#ffc634')
      dot(0, 0, 2, ink)
      if (f.key < 0) text('✦', 13, -16, 18)
    }
  })
  put(f.key, () => {
    dot(0, 0, 17, '#61428c')
    text('🔑', 0, 0, 22)
  })
  put(f.banana, () => {
    dot(0, 0, 17, '#23684b')
    text('🍌', 0, 0, 23)
  })
  for (const n of f.peels)
    put(n, () => {
      dot(0, 0, 16, '#bf5727')
      text('🍌', 0, 0, 21)
    })
}

let expression = ''
function playerPortrait(g: Game) {
  const next = g.hidden
    ? 'sleep'
    : g.chased
      ? 'scared'
      : g.heard || g.owners.some((o) => o.ez === g.z && o.notice > 0)
        ? 'alert'
        : g.flash > 0
          ? 'happy'
          : 'normal'
  if (next + g.animal + ':' + g.costume === expression) return
  expression = next + g.animal + ':' + g.costume
  const old = c
  c = document.querySelector<HTMLCanvasElement>('#face')!.getContext('2d')!
  c.clearRect(0, 0, c.canvas.width, c.canvas.height)
  c.save()
  c.translate(5, 12)
  character(g.animal, g.costume, 24, 21)
  if (next === 'scared') {
    box(21, 32, 7, 5, ink)
    box(23, 35, 3, 2, '#ee736f')
    box(40, 5, 5, 8, '#75e8ff')
  } else if (next === 'alert') {
    for (const x of [10, 31]) {
      box(x, 20, 9, 8, 'white')
      box(x + 5, 22, 4, 6, ink)
      box(x, 16, 10, 3, ink)
    }
    box(21, 33, 7, 2, ink)
  } else if (next === 'happy' || next === 'sleep') {
    for (const x of [10, 31]) {
      box(x, 21, 9, 7, ink)
      box(x, 24, 9, 2, 'white')
      if (next === 'happy') box(x + 3, 22, 3, 2, 'white')
    }
    if (next === 'happy') {
      box(21, 33, 7, 3, ink)
      box(23, 35, 4, 2, '#ed5675')
    }
  }
  c.restore()
  c = old
}
function coin() {
  dot(0, 2, 14, '#70321a')
  dot(0, 0, 13, '#fff59c')
  dot(0, 0, 11, '#ea8505')
  dot(0, 0, 9, '#ffb700')
  c.fillStyle = '#fff9ab'
  c.beginPath()
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5,
      r = i % 2 ? 4 : 9
    c.lineTo(Math.sin(a) * r, -Math.cos(a) * r)
  }
  c.fill()
}
const fillColors = [
  '#ff342c77',
  '#c297ff70',
  '#ffce276e',
  '#dbb4ffa6',
  '#ffed97aa',
]
const lineColors = ['#ff4933', '#cda5ff', '#ffd64b']

function classic(second: boolean) {
  dot(0, 5, 19, ink)
  dot(0, 5, 16, second ? '#7546d2' : '#c54846')
  sprite(second ? secondOwner : neighbor, 0, -3)
}

export function portrait(
  canvas: HTMLCanvasElement,
  kind: Kind,
  time: number,
  mystery = false,
) {
  const old = c
  c = canvas.getContext('2d')!
  c.clearRect(0, 0, canvas.width, canvas.height)
  c.save()
  c.scale(canvas.width / 88, canvas.height / 88)
  const step = Math.floor(time * (kind === 'athlete' ? 7 : 4)) % 2
  const cycle = time % 3
  const sleeping = kind === 'sleeper' && cycle < 2.4
  c.translate(44, 49 + Math.round(2 * Math.sin(time * 5)))
  if (kind === 'classic') {
    c.save()
    c.translate(1 / 3, 0)
    c.scale(4 / 3, 4 / 3)
    classic(false)
    c.restore()
  } else {
    neighborSprite(
      c,
      kind,
      sleeping ? 0 : step,
      kind === 'sleeper' ? sleeping : cycle > 1.8,
    )
  }
  if (mystery) {
    c.globalCompositeOperation = 'source-in'
    box(-44, -48, 88, 88, '#493d65')
    c.globalCompositeOperation = 'source-over'
    text('?', 0, 0, 32)
  } else if (sleeping) {
    c.translate(25, -35 - step)
    c.scale(2 / 3, 2 / 3)
    sign(c, 'sleep')
  }
  c.restore()
  c = old
}

function neighborSprites() {
  for (const second of [false, true])
    bake(second ? 'second' : 'first', 54, 54, () => classic(second))
  for (const kind of kinds) {
    if (kind === 'classic') continue
    for (const action of [false, true])
      for (const step of [0, 1])
        bake(kind + step + Number(action), 72, 72, () =>
          neighborSprite(c, kind, step, action),
        )
  }
  for (const key of signNames) bake(key, 48, 38, () => sign(c, key))
  bake('bubble', 54, 46, () => {
    box(-26, -15, 52, 30, ink)
    box(-22, -19, 44, 38, ink)
    box(-23, -12, 46, 24, '#fffae6')
    box(-19, -16, 38, 32, '#fffae6')
    box(-5, 18, 10, 4, ink)
    box(-2, 15, 4, 4, '#fffae6')
  })
  bake('biscuit', 42, 42, () => {
    dot(0, 0, 19, ink)
    dot(0, 0, 17, '#2da7ae')
    sign(c, 'treat')
  })
  bake('target', 46, 46, () => {
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 2)
      box(-23, -23, 16, 8, ink)
      box(-23, -23, 8, 16, ink)
      box(-21, -21, 12, 4, '#ffe45f')
      box(-21, -21, 4, 12, '#ffe45f')
    }
  })
  bake('countdown', 44, 10, () => box(-22, -5, 44, 10, ink))
  bake('remaining', 40, 6, () => box(-20, -3, 40, 6, '#ffee7d'))
}
export function resetSprites() {
  // Reclaim localized label slots when switching languages.
  frames.clear()
  atlas.getContext('2d')!.clearRect(0, 0, atlas.width, atlas.height)
  left = top = 2
  row = 0
  prepare()
}
function prankSprites() {
  const edge = '#243050',
    gold = '#ffcb57',
    aqua = '#62f0d7'
  for (const active of [false, true]) {
    bake(active ? 'tvOn' : 'tv', 44, 44, () => {
      box(-11, 12, 22, 4, ink)
      panel(-18, -14, 36, 26, edge)
      box(-14, -10, 23, 17, active ? aqua : '#809bc9')
      box(-12, -8, 12, 3, '#ecfbff')
      box(11, -5, 4, 4, gold)
      box(11, 2, 4, 4, active ? '#59ff75' : '#ff695c')
    })
    bake(active ? 'shut' : 'open', 42, 42, () => {
      if (active) {
        panel(-18, -17, 36, 34, '#af5a38')
        box(-12, -13, 22, 10, '#dc8951')
        box(8, 1, 6, 6, gold)
      } else {
        for (const x of [-16, 10]) {
          box(x, -10, 7, 20, ink)
          box(x + 1, -8, 5, 16, gold)
        }
      }
    })
  }
  bake('remote', 44, 44, () => {
    panel(-10, -17, 20, 34, edge)
    box(-6, -13, 6, 6, '#ff6166')
    box(2, -13, 4, 6, aqua)
    for (const y of [-3, 3, 9])
      for (const x of [-6, 2]) box(x, y, 5, 4, '#a8cbe8')
  })
  bake('screen', 66, 16, () => {
    box(-33, -8, 66, 16, aqua)
    for (const x of [-22, 0, 22]) box(x - 6, -6, 12, 12, gold)
  })
  bake('alarm', 44, 44, () => {
    for (const x of [-10, 10]) {
      dot(x, -11, 8, ink)
      dot(x, -11, 6, '#48ceac')
      box(x - 2, 10, 4, 7, ink)
    }
    dot(0, 0, 15, ink)
    dot(0, 0, 12, '#dcfff6')
    box(-2, -9, 4, 11, ink)
    box(0, -2, 8, 4, ink)
  })
  bake('box', 44, 44, () => {
    panel(-17, -14, 34, 29, '#c27a42')
    box(-14, -11, 28, 8, '#f2b966')
    box(-4, -12, 8, 12, '#ffe7a4')
    for (const x of [-9, 5]) box(x, 3, 5, 6, ink)
  })
  bake('soap', 44, 44, () => {
    panel(-16, -7, 31, 18, '#ff8baf')
    box(-11, -4, 18, 4, '#ffdbeb')
    dot(9, -10, 6, edge)
    dot(9, -10, 4, aqua)
    dot(0, -15, 3, 'white')
  })
  bake('puddle', 58, 48, () => {
    for (const x of [-13, 0, 13]) {
      dot(x, 3, 14, edge)
      dot(x, 3, 12, '#71daeb')
      dot(x - 2, 1, 6, 'white')
    }
  })
  bake('toy', 44, 44, () => {
    for (const x of [-10, 10]) dot(x, -10, 7, ink)
    dot(0, 0, 16, ink)
    dot(0, 0, 13, '#c7afc9')
    for (const x of [-6, 6]) {
      dot(x, 0, 6, ink)
      box(x - 2, -2, 4, 4, 'white')
    }
    box(-4, 6, 8, 3, ink)
    box(-7, 12, 14, 6, '#ff5274')
  })
  bake('gold', 44, 44, () => {
    panel(-18, -12, 36, 28, gold)
    box(-15, -8, 30, 6, '#fff6b8')
    box(-15, -1, 30, 4, '#ab502c')
    panel(-5, -3, 10, 11, aqua)
  })
  for (const status of ['worried', 'surprised'])
    bake(status, 48, 42, () => {
      for (const x of [-10, 10]) {
        box(x - 4, -1, 8, 7, 'white')
        box(x - 1, 0, 4, 6, ink)
      }
      box(-3, 12, 6, status === 'worried' ? 5 : 2, ink)
      if (status === 'worried') box(16, -14, 5, 8, aqua)
    })
}
function prepare() {
  prankSprites()
  makeStamps((key, name, frame) =>
    bake(key, 40, 40, () => paintMotif(c, name, frame)),
  )
  for (const step of [0, 1])
    bake('nap' + step, 72, 72, () => sleepingDog(c, step))
  bake('whitePaw', 20, 20, () => paw(c, true))
  bake('stickyPaw', 20, 20, () => paw(c, false))
  bake('outage', 216, 120, () => {
    const shade = c.createRadialGradient(0, 0, 5, 0, 0, 18)
    shade.addColorStop(0, '#08194700')
    shade.addColorStop(1, '#07123ce0')
    c.fillStyle = shade
    c.fillRect(-108, -60, 216, 120)
  })
  bake('shade', 432, 240, () => {
    const light = c.createRadialGradient(0, 0, 14, 0, 0, 44)
    light.addColorStop(0, '#06133308')
    light.addColorStop(1, '#040c2fd9')
    c.fillStyle = light
    c.fillRect(-216, -120, 432, 240)
  })
  bake('magnet', 202, 202, () => {
    c.strokeStyle = '#c576fc'
    c.lineWidth = 3
    c.beginPath()
    c.arc(0, 0, 2.4 * S, 0, 7)
    c.stroke()
  })
  for (const color of ['#ff7b32', '#fff4c4'])
    bake(color, 116, 116, () => {
      c.strokeStyle = color
      c.lineWidth = 4
      c.beginPath()
      c.arc(0, 0, 53, 0, 7)
      c.stroke()
    })
  for (const color of [...fillColors, ...lineColors, '#f4498c7d', '#ffdbec'])
    bake(color, 6, 6, () => box(-3, -3, 6, 6, color))
  for (const item of powerIds)
    bake(item, 44, 44, () => {
      dot(0, 0, 18, '#3b2465')
      dot(0, 0, 15, '#8664c4')
      text(powerIcon[item], 0, 0, 22)
    })
  bake('coin', 38, 38, coin)
  bake('sparkle', 12, 12, () => {
    box(-2, -5, 3, 10, 'white')
    box(-5, -2, 9, 3, 'white')
  })
  neighborSprites()
  bake('lamp', 12, 12, () => dot(0, 0, 5, '#fffac7'))
  for (const color of ['#d93535', '#197b9e'])
    bake(color, 50, 50, () => {
      dot(0, 1, 23, 'white')
      dot(0, 1, 20, color)
    })
  for (const animal of animals.keys())
    for (const id of costumes.keys())
      bake('face' + animal + ':' + id, 64, 68, () =>
        character(animal, id, 0, 0),
      )
  for (let a = -4; a <= 4; a++)
    bake('tail' + a, 84, 48, () => {
      for (let i = 0; i < 5; i++)
        dot(-15 - i * 4, 11 - i * 3 + (a * i) / 4, 7, i % 2 ? '#b4a1b9' : ink)
    })
  for (let a = -4; a <= 4; a++) {
    bake('mouse' + a, 84, 48, () => {
      for (let i = 0; i < 10; i++)
        dot(
          -16 - i * 2.5,
          10 + Math.sin(i * 0.7) * 5 + (a * i) / 5,
          2.5,
          palette.p,
        )
    })
    bake('monkey' + a, 84, 48, () => {
      for (let i = 0; i < 19; i++) {
        const angle = i * 0.34
        dot(
          -27 + Math.cos(angle) * (13 - i / 2),
          Math.sin(angle) * (13 - i / 2) + a,
          3,
          palette.o,
        )
      }
    })
    bake('fox' + a, 84, 48, () => {
      for (let i = 0; i < 6; i++)
        dot(
          -15 - i * 4,
          12 - i * 3 + (a * i) / 4,
          [5, 7, 9, 10, 8, 5][i],
          i >= 4 ? palette.w : palette.r,
        )
    })
  }
  bake('puff', 84, 48, () => dot(-22, 10, 8, palette.w))
  bake('panda', 84, 48, () => dot(-21, 10, 7, ink))
  for (const label of ['!', '?', '✦ ✦'])
    bake(label, 86, 42, () => text(label, 0, 0, label.length > 1 ? 18 : 28))
}
const rays: Point[] = Array.from({ length: 113 }, () => ({ x: 0, y: 0 }))
function beam(g: Game, o: Game['owners'][number]) {
  const x = o.enemy.x * S,
    y = o.enemy.y * S
  rays[0].x = x
  rays[0].y = y
  for (let i = 1; i < rays.length; i++) {
    const a = o.angle + g.beam * ((2 * (i - 1)) / (rays.length - 2) - 1)
    const dx = Math.cos(a),
      dy = Math.sin(a),
      d = g.rayDistance(o, dx, dy) * S
    rays[i].x = x + dx * d
    rays[i].y = y + dy * d
  }
  const index = o.hunt > 0 ? 0 : o.second ? 1 : 2
  const fill = fillColors[index + (g.night && index ? 2 : 0)],
    line = lineColors[index]
  cone(fill, line)
}
function cone(fill: string, line: string) {
  if (gpu) {
    gpu.cone(rays, frames.get(fill)!, frames.get(line)!)
    return
  }
  c.beginPath()
  c.moveTo(rays[0].x, rays[0].y)
  for (const point of rays) c.lineTo(point.x, point.y)
  c.closePath()
  c.fillStyle = fill
  c.fill()
  c.strokeStyle = line
  c.lineWidth = 2
  c.stroke()
}

function drawTricks(g: Game) {
  const f = g.floor.fun
  function put(n: number, sprite: string, scale = 1) {
    if (n < 0) return
    const p = pos(n)
    stamp(sprite, p.x * S, p.y * S, scale, scale)
  }
  if (g.floor.tvSpots.length) {
    put(f.tv, 'remote')
    if (f.screen) {
      const p = pos(g.floor.tiles.indexOf(14))
      stamp(
        'screen',
        (p.x + 0.5) * S,
        p.y * S,
        1,
        0.85 + 0.15 * Math.sin((reduce.matches ? 0 : g.elapsed) * 11),
      )
    }
  } else put(f.tv, f.screen ? 'tvOn' : 'tv')
  put(f.alarm, 'alarm', f.ring ? 1 + 0.14 * Math.sin((reduce.matches ? 0 : g.elapsed) * 23) : 1)
  put(f.toy, 'toy')
  put(f.soap, 'soap')
  put(f.box, 'box')
  for (const n of [f.door, f.mate]) put(n, f.closed ? 'shut' : 'open')
  put(f.decoy, 'toy', 1.22)
  put(f.puddle, 'puddle')
  if (!g.z) put(g.neighborhood.treat, 'biscuit')
  put(f.gold, 'gold')
  if (f.gold >= 0) {
    const p = pos(f.gold)
    stamp('sparkle', p.x * S + 13, p.y * S - 16 + 4 * Math.sin((reduce.matches ? 0 : g.elapsed) * 5))
  }
}

type Owner = Game['owners'][number]
function traces(g: Game) {
  const { tracks, scents } = g.neighborhood
  for (const p of tracks)
    if (p.z === g.z)
      stamp(p.flour ? 'whitePaw' : 'footprint', p.x * S, p.y * S + 5, 1, 1, Math.sqrt(p.left / p.life))
  for (const p of scents)
    if (p.z === g.z)
      stamp(
        'scent',
        p.x * S + 8,
        p.y * S - 10 + Math.sin((reduce.matches ? 0 : g.elapsed) * 6 + p.id) * 2,
        1,
        1,
        Math.sqrt(p.left / p.life),
      )
}

function drawOwner(g: Game, o: Owner) {
  const t = (reduce.matches ? 0 : g.elapsed)
  const { phase } = o.special
  const x = Math.round(o.enemy.x * S),
    y = Math.round(o.enemy.y * S)
  const sleeping = phase === 'sleep'
  const speed =
    phase === 'sprint' ? 12 : sleeping || phase === 'recover' ? 2 : 5
  const step = sleeping || o.slip > 0 ? 0 : Math.floor(t * speed) % 2
  const action =
    sleeping ||
    phase === 'track' ||
    phase === 'recover' ||
    phase === 'inspect' ||
    phase === 'repair' ||
    (o.kind === 'grandma' && t % 4 < 0.6)
  const key =
    o.kind === 'classic'
      ? o.second
        ? 'second'
        : 'first'
      : o.kind + step + Number(action)
  const scale = o.kind === 'classic' ? 1 : 0.84
  if (phase === 'sprint') {
    const offset = 32 + 5 * step
    stamp(
      'rush',
      x - Math.cos(o.angle) * offset,
      y - Math.sin(o.angle) * offset,
    )
  }
  const bob = phase === 'wake' ? -5 : Math.round(Math.sin(t * speed * 2) * 2)
  stamp(key, x, y + bob, scale, scale)
  if (g.night && o.slip <= 0 && !asleep(o))
    stamp('lamp', x + Math.cos(o.angle) * 23, y + Math.sin(o.angle) * 23)
}

function countdown(x: number, y: number, ratio: number) {
  const width = Math.min(1, Math.max(0, ratio))
  stamp('countdown', x, y)
  stamp('remaining', x - 20 * (1 - width), y, width)
}

function bubble(key: string, x: number, y: number) {
  stamp('bubble', x, y)
  const size = key === 'footprint' ? 1.5 : 0.9
  stamp(key, x, y, size, size)
}

// Draw warnings last so a hidden player's label cannot cover the inspected spot.
function signalOwner(g: Game, o: Owner) {
  const { phase, left, focus } = o.special
  const t = (reduce.matches ? 0 : g.elapsed),
    x = o.enemy.x * S,
    y = o.enemy.y * S
  const top = Math.max(19, y - 47 + 2 * Math.sin(t * 9))
  if (o.slip > 0) {
    stamp('✦ ✦', x, top)
    return
  }
  if (phase === 'inspect' || phase === 'repair') {
    const p = pos(focus)
    const tx = p.x * S,
      ty = p.y * S
    stamp('target', tx, ty)
    stamp(phase, tx, ty)
    const seconds = timing(g.rules)
    countdown(
      tx,
      ty + 21,
      left / (phase === 'inspect' ? seconds.inspection : seconds.repair),
    )
    return
  }
  if (phase === 'sleep' || phase === 'wake') {
    bubble(phase, x, top)
    return
  }
  const alert = o.hunt > 0 || o.notice > 0 || o.heard > 0
  const special = phase === 'track' || phase === 'ready' || phase === 'recover'
  if (special) {
    bubble(phase === 'track' ? 'footprint' : phase, x + (alert ? 11 : 0), top)
    if (phase === 'ready') countdown(x, top + 16, left / behavior.ready)
  }
  if (alert)
    stamp(
      o.hunt > 0 ? '!' : '?',
      x - (special ? 25 : 0),
      special ? top : top + 8,
    )
}

function drawDog(g: Game, layer: 'body' | 'signal') {
  const dog = g.neighborhood.dog
  if (!dog || dog.z !== g.z) return
  const { p, phase, left } = dog
  const x = Math.round(p.x * S),
    y = Math.round(p.y * S)
  const step = reduce.matches ? 0 : Math.floor(g.elapsed * (phase === 'sleep' ? 1.6 : 6)) % 2
  if (layer === 'body') {
    if (phase === 'sleep') {
      stamp('nap' + step, x, y, 0.75, 0.75)
      return
    }
    const sniff = phase === 'sniff' || phase === 'eat'
    const rise = phase === 'wake' && !reduce.matches ? Math.sin(Math.PI * left / behavior.wake) : 0
    stamp('dog' + step + Number(sniff), x, y - step * 2 - 7 * rise, 0.75, 0.75 + 0.12 * rise)
  } else if (phase === 'sleep' || phase === 'wake') {
    bubble(phase, x, Math.max(19, y - 40 - 4 * step))
  } else if (phase === 'eat') {
    bubble('treat', x, y - 43)
    countdown(x, y + 24, left / behavior.eat)
  } else if (phase === 'sniff') {
    stamp('scent', x + 17, y + 9 - step * 4)
  } else if (phase === 'bark') {
    const progress = 1 - left / behavior.bark
    const scale = 0.5 + ((progress * 2) % 1)
    stamp('#ff7b32', x, y, scale, scale, 1 - 0.6 * progress)
    bubble('bark', x, Math.max(19, y - 42 - 4 * step))
  }
}

function scanBeam(g: Game, m: Mechanism) {
  const x = m.p.x * S, y = m.p.y * S
  rays[0].x = x
  rays[0].y = y
  for (let i = 1; i < rays.length; i++) {
    const angle = m.angle + sensorBeam * (2 * (i - 1) / (rays.length - 2) - 1)
    const d = sensorRange(g, m, angle) * S
    rays[i].x = x + d * Math.cos(angle)
    rays[i].y = y + d * Math.sin(angle)
  }
  cone('#f4498c7d', '#ffdbec')
}

function crossing(m: Mechanism, x: number, y: number) {
  const cars = trainCars(m)
  const dx = cars[0].x - cars[1].x, dy = cars[0].y - cars[1].y
  const angle = Math.atan2(dy, dx)
  const width = Math.hypot(dx, dy)
  const blocked = m.phase === 'active'
  if (blocked || m.phase === 'warning') {
    const opening = blocked ? 0 : 1 - Math.min(1, m.t / 0.9)
    for (const sign of [-1, 1]) {
      const shift = sign * opening * 13
      stamp('crossing', x + shift * Math.cos(angle), y + shift * Math.sin(angle),
        1, 1, 1, angle + (sign < 0 ? Math.PI : 0))
    }
    if (!blocked) stamp('!', x, y)
  }
  for (let i = 0; i < cars.length; i++) {
    stamp(i === 0 ? 'train' : i === 1 ? 'wagon' : 'caboose',
      cars[i].x * S, cars[i].y * S, width, 0.74, 1, angle)
  }
}

function mechanisms(g: Game, t: number) {
  const frame = Math.floor(t * 7) % 3
  for (const m of g.mechanisms[g.z]) {
    const { angle, cells, kind, phase, pulse } = m
    const active = phase === 'active', warning = phase === 'warning'
    const x = m.p.x * S, y = m.p.y * S
    const last = cells[cells.length - 1]
    for (const n of cells) {
      const u = (n % W + 0.5) * S, v = (Math.floor(n / W) + 0.5) * S
      switch (kind) {
        case 'wet':
          stamp('wet' + frame, u, v)
          break
        case 'tunnel':
          stamp('tunnel', u, v, 1, 1, 1, angle)
          if (n === m.n || n === last)
            stamp('mouth', u, v, 1, 1, 1, n === m.n ? angle : angle + Math.PI)
          else if (frame === 1) stamp('sparkle', u + 6, v - 4)
          break
        case 'belt':
          stamp('belt' + frame, u, v, 1, 1, 1, angle)
          break
        case 'train':
          stamp('rails', u, v, 1, 1, 1, angle)
          break
        case 'car':
          stamp('lane', u, v, 1, 1, 0.72, angle)
          stamp('chevron', u, v, 0.7, 0.7, 0.72, angle)
          break
        case 'passage': {
          const opening = phase === 'open' && m.t < 0.5 && !reduce.matches
          const scale = opening ? 0.4 + 1.2 * m.t : 1
          stamp(phase === 'open' ? 'revealed' : kind, u, v, scale, 1)
          if (phase === 'open') stamp('sparkle', u + 10, v - 11 + frame)
          break
        }
        case 'spring':
          if (n === m.n) {
            const s = pulse > 0.5 && !reduce.matches ? 0.82 : 1
            stamp('spring', u, v, s, s)
          } else if (n === last) stamp('landing', u, v)
          else stamp('chevron', u, v, 0.6, 0.6, 0.65, angle)
          break
        case 'gate':
          stamp(active ? 'closedGate' : warning ? 'warningGate' + frame : kind,
            u, v, 1, 1, 1, angle)
          if (warning) stamp('!', u, v)
          if (active) stamp('stop', u, v, 0.65, 0.65)
          break
        case 'bridge': {
          stamp('moat' + frame, u, v, 1, 1, 1, angle)
          const progress = !reduce.matches && (active || phase === 'recovery')
            ? Math.min(1, m.t / 0.35) : 1
          const length = active ? 1 - progress : progress
          if (length > 0) stamp('bridge', u, v, length, 1, 1, angle + Math.PI / 2)
          if (warning) stamp('!', u, v)
          if (active) stamp('stop', u, v, 0.75, 0.75)
          break
        }
        case 'chocolate':
        case 'flour':
        case 'creak':
          stamp(kind, u, v)
          break
        case 'jet': {
          const dx = Math.cos(angle), dy = Math.sin(angle)
          stamp('jet', u - dx * 9, v - dy * 9, 0.64, 0.64, 1, angle)
          if (active) stamp('spray' + frame, u + 6 * dx, v + 6 * dy, 0.8, 1, 1, angle)
          if (warning || phase === 'recovery') {
            stamp('drops' + frame, u + 8 * dx, v + 8 * dy, 0.75, 0.75)
            if (warning) stamp('!', u + 10 * dx, v + 10 * dy)
          }
          break
        }
        case 'armor': {
          const tilt = active && !reduce.matches
            ? 0.3 * Math.sin(m.t * 25) + Math.max(0, m.t - 0.27) * 4 : 0
          stamp(phase === 'fallen' ? phase : kind, u, v, 1, 1, 1, tilt)
          break
        }
      }
    }
    if (kind === 'train') crossing(m, x, y)
    else if (kind === 'sensor') {
      scanBeam(g, m)
      stamp(kind, x, y, 1, 1, 1, angle)
      if (pulse > 0) stamp('!', x, y - 25)
    } else if (kind === 'vacuum' || kind === 'car') {
      const scale = m.temporary && !reduce.matches
        ? Math.min(1, 0.6 + Math.min(g.calendar.duration - g.calendar.left, g.calendar.left)) : 1
      stamp(kind === 'car' ? kind : kind + frame, x, y, scale, scale, 1, angle)
      if (pulse) stamp('sparkle', x, y - 17)
    }
    if (pulse && (kind === 'creak' || kind === 'armor' || kind === 'passage')) {
      const scale = reduce.matches ? 0.75 : 0.52 + 0.6 - pulse
      stamp(kind === 'passage' ? '#fff4c4' : '#ff7b32', x, y, scale, scale, Math.min(1, pulse * 3))
    }
  }
}

function eventItems(g: Game, t: number) {
  const { kind, phase, items, left, duration } = g.calendar
  if (phase !== 'active') return
  for (const item of items) {
    if (item.z !== g.z || (item.taken && !item.pop)) continue
    const x = (item.n % W + 0.5) * S, y = (Math.floor(item.n / W) + 0.5) * S
    if (item.taken) {
      const scale = reduce.matches ? 1.8 : 2.4 - item.pop * 2
      stamp('confetti', x, y, scale, scale, Math.min(1, item.pop * 4))
    } else {
      const scale = reduce.matches ? 1 : Math.min(1, 0.45 + left * 2, 0.45 + (duration - left) * 2)
      const bob = reduce.matches ? 0 : Math.round(3 * Math.sin(t * 4 + item.n))
      stamp(kind, x, y + bob, scale, scale)
    }
  }
}

function jumpScale(jump: number, x: number, y: number) {
  if (!jump) return 1
  stamp('shadow', x, y + 9, 1.5, 1.3)
  if (reduce.matches) return 1
  if (jump > 0.5) return 1 - 0.18 * Math.sin((jump - 0.5) * Math.PI * 10)
  if (jump < 0.09) stamp('confetti', x, y, 1.9, 1.9)
  return 1 + 0.32 * Math.sin(jump * 2 * Math.PI)
}

function stickyPaws(x: number, y: number, t: number) {
  const step = Math.round(Math.sin(t * 15) * 3)
  stamp('stickyPaw', x - 12, y + 17 + step)
  stamp('stickyPaw', x + 12, y + 17 - step)
}

let cached: Game['floor'] | undefined
let version = ''
export function draw(g: Game, partner?: Partner, seat = 0, captured = false) {
  const f = g.floor
  const next = [g.theme, f.key, f.banana, f.unlocked, f.webs.size, ...f.peels].join(',')
  const changed = cached !== f || version !== next
  if (changed) {
    decorate(g)
    c = background.getContext('2d')!
    objects(g)
    c = surface.getContext('2d')!
    cached = f
    version = next
  }
  playerPortrait(g)
  const t = reduce.matches ? 0 : g.elapsed
  banner(g.calendar)
  if (!gpu) c.drawImage(background, 0, 0)
  for (let col = 1; col < W - 1; col += 5) {
    const bob = reduce.matches ? 0 : Math.round(2 * Math.sin(t * 3 + col))
    stamp(emblems[g.theme], (col + 0.5) * S, 19 + bob, 0.8, 0.8)
    if (col !== 11) stamp(emblems[g.theme], (col + 0.5) * S, H * S - 20 - bob, 0.8, 0.8)
  }
  mechanisms(g, t)
  eventItems(g, t)
  for (const [n, item] of f.items) {
    const x = ((n % W) + 0.5) * S,
      y = (Math.floor(n / W) + 0.5) * S + (reduce.matches ? 0 : 2 * Math.sin(t * 4 + n))
    if (item === 'coin') {
      stamp(item, x, y, reduce.matches ? 1 : 0.87 + 0.13 * Math.cos((t + n) * 3))
      if (!reduce.matches && Math.sin((t + n) * 3) > 0.32) stamp('sparkle', x + 10, y - 11)
    } else stamp(item, x, y)
  }
  drawTricks(g)
  const focus = g.focus,
    px = Math.round(focus.x * S),
    py = Math.round(focus.y * S)
  if (g.night) stamp('shade', px, py, 5, 5)
  if (g.calendar.phase === 'active' && g.calendar.kind === 'blackout') {
    const { left, duration } = g.calendar
    stamp('outage', px, py, 10, 10, Math.min(1, left, duration - left))
  }
  for (const o of g.owners)
    if (o.ez === g.z && o.slip <= 0 && !asleep(o)) beam(g, o)
  traces(g)
  drawDog(g, 'body')
  for (const o of g.owners) if (o.ez === g.z) drawOwner(g, o)
  if (g.pulse > 0 && !g.hidden) {
    const scale = (26 + (0.3 - g.pulse) * 90) / 53
    stamp(g.heard ? '#ff7b32' : '#fff4c4', px, py, scale, scale, g.pulse / 0.3)
  }
  if (g.magnet > 0) stamp('magnet', px, py)
  const under = sheltered(g)
  const alpha = g.hidden || g.ghost > 0 ? 0.55 : under ? 0.68 : 1,
    sy = g.hidden ? 0.62 : under ? 0.76 : jumpScale(g.motion.jump, px, py),
    sx = sy * g.facing
  stamp(g.chased ? '#d93535' : '#197b9e', px, py, sx, sy, alpha)
  const wag = Math.round(Math.sin(t * 6) * 4)
  const tail = tails[g.animal]
  stamp(g.animal < 4 ? tail + wag : tail, px, py, sx, sy, alpha)
  stamp(
    'face' + g.animal + ':' + g.costume,
    px,
    py + (g.moving ? Math.round(Math.sin(t * 17) * 3) : 0),
    sx,
    sy,
    alpha,
  )
  if (g.kit.box) stamp('box', px, py, 1.58, 1.58)
  else if (
    !g.hidden &&
    (g.chased || g.heard || g.owners.some((o) => o.ez === g.z && o.notice > 0))
  )
    stamp(
      g.chased ? 'worried' : 'surprised',
      px,
      py + (g.moving ? Math.round(Math.sin(t * 17) * 3) : 0),
      sx,
      sy,
      alpha,
    )
  if (g.motion.sticky && !g.hidden) stickyPaws(px, py, t)
  if (partner) {
    const marker = (n: number, x: number, y: number, held: boolean) => {
      const label = held ? 'SOS' : n === 0 ? '①' : '②'
      bake(label, 78, 34, () => text(label, 0, 0, 24))
      stamp(label, x, y < 40 ? y + 32 : y - 30)
    }
    if (partner.z === g.z) {
      const x = partner.p.x * S,
        y = partner.p.y * S
      const size = partner.sheltered ? 0.76 : jumpScale(partner.jump ?? 0, x, y)
      stamp(
        'face' + (partner.animal ?? 0) + ':' + partner.costume,
        x,
        y,
        size,
        size,
        partner.hidden || partner.sheltered ? 0.5 : 1,
      )
      if (partner.sticky && !partner.hidden) stickyPaws(x, y, t)
      if (partner.boxed) stamp('box', x, y, 1.58, 1.58)
      marker(1 - seat, x, y, partner.captured)
    }
    marker(seat, px, py, captured)
  }
  if (g.hidden || g.flash > 0) {
    const label = g.hidden
      ? translate('Caché !')
      : g.message.startsWith('Étage ')
        ? translate('Étage') + ' ' + g.z
        : translate(g.message)
    bake(label, 256, 40, () =>
      text(label, 0, 0, Math.min(23, Math.floor(365 / label.length))),
    )
    stamp(
      label,
      Math.min(960, Math.max(120, px)),
      py < 75 ? py + 42 : py - 46 + Math.max(0, g.flash) * 12,
    )
  }
  drawDog(g, 'signal')
  for (const o of g.owners) if (o.ez === g.z) signalOwner(g, o)
  gpu?.present(changed, dirty)
  dirty = false
}
