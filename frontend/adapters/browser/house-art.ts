import { houses } from './catalog.generated.ts'
import { house } from '../../../shared/domain/houses.ts'
import { sleepingDog } from './neighbor-art'

// Each stamp is painted once, in a 20 × 20 grid. Positive X is the direction
// of travel. The renderer rotates the whole stamp, including its signal.
const ink = '#241c38',
  white = '#fff9df',
  lemon = '#ffe76b',
  amber = '#fc9b39'
const cherry = '#ec4865',
  berry = '#a12752',
  mint = '#73fada',
  leaf = '#399977'
const blue = '#3065b7',
  sky = '#51c6f6',
  ice = '#ccfaff',
  steel = '#7982af'
const cocoa = '#713735',
  caramel = '#cf7540',
  cream = '#ffcd89'
export const houseArt = (choice: number) => houses[house(choice).id]
const emblems = new Set(Object.values(houses).map((h) => h.emblem))
type Ctx = CanvasRenderingContext2D
function brush(c: Ctx) {
  function rect(x: number, y: number, w: number, h: number, color: string) {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  function rim(
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    edge = ink,
  ) {
    rect(x, y, w, h, edge)
    rect(x + 1, y + 1, w - 2, h - 2, color)
  }
  function oval(x: number, y: number, rx: number, ry: number, color: string) {
    for (let dy = -ry; dy < ry; dy++) {
      const span = Math.round(rx * Math.sqrt(1 - ((dy + 0.5) / ry) ** 2))
      rect(x - span, y + dy, 2 * span, 1, color)
    }
  }
  function disk(x: number, y: number, r: number, color: string, edge = ink) {
    oval(x, y, r, r, edge)
    oval(x, y, r - 1, r - 1, color)
  }
  return { rect, rim, oval, disk }
}

function gateHeight(name: string, frame: number) {
  if (name === 'gate') return 3
  if (name === 'closedGate') return 10
  return 4 + frame
}

function gateRim(height: number) {
  if (height === 3) return mint
  if (height === 10) return cherry
  return lemon
}

function flourColors(name: string) {
  if (name === 'wet') return { edge: blue, body: sky }
  if (name === 'chocolate') return { edge: '#4c2332', body: '#893e2d' }
  return { edge: '#bd8693', body: '#fffcf0' }
}

function carColor(name: string) {
  if (name === 'train') return cherry
  if (name === 'wagon') return leaf
  return blue
}

function motif(c: Ctx, name: string, frame = 0) {
  const { rect, rim, oval, disk } = brush(c)
  switch (name) {
    case 'flower':
      for (const x of [-4, 4]) oval(10 + x, 14, 4, 3, leaf)
      for (const x of [-3, 3])
        for (const y of [-3, 3]) disk(10 + x, 9 + y, 4, white)
      disk(10, 9, 4, lemon)
      rect(9, 8, 2, 1, white)
      break
    case 'robot':
      rim(1, 8, 18, 6, steel)
      rect(9, 3, 2, 5, ink)
      disk(10, 3, 3, cherry)
      rim(3, 5, 14, 13, ice)
      rim(5, 7, 10, 7, '#324069')
      for (const x of [7, 11]) rect(x, 9, 2, 3, mint)
      rect(8, 15, 4, 1, ink)
      break
    case 'shield':
      for (let i = 0; i < 7; i++) {
        rect(2 + i, 4 + i, 16 - i * 2, 9, ink)
        rect(3 + i, 4 + i, 14 - i * 2, 8, lemon)
      }
      rim(2, 2, 16, 5, lemon)
      for (let i = 0; i < 6; i++) rect(4 + i, 5 + i, 12 - i * 2, 7, berry)
      rect(7, 9, 6, 2, amber)
      for (const x of [7, 9, 12]) rect(x, 7, 1, 3, lemon)
      break
    case 'fish':
      for (let i = 0; i < 5; i++)
        rect(1 + i, 5 + i, 1, 10 - 2 * i, i ? amber : cocoa)
      oval(11, 6, 3, 3, cherry)
      oval(11, 10, 8, 6, ink)
      oval(11, 10, 7, 5, amber)
      rect(8, 5, 2, 10, white)
      rect(12, 5, 1, 10, white)
      rect(14, 8, 2, 3, ink)
      rect(14, 8, 1, 1, white)
      rect(5, 8, 3, 1, lemon)
      break
    case 'cake':
      rim(3, 8, 14, 10, caramel)
      rect(4, 13, 12, 2, white)
      rect(4, 15, 12, 1, cherry)
      rim(2, 6, 16, 6, white)
      for (const x of [3, 8, 13]) oval(x + 2, 10, 2, 2, white)
      for (const x of [6, 10, 14]) disk(x, 6, 3, cherry)
      rect(8, 2, 4, 2, leaf)
      rect(5, 5, 1, 1, white)
      break
    case 'bear':
      for (const x of [5, 15]) disk(x, 5, 4, cream, cocoa)
      disk(10, 11, 8, caramel, cocoa)
      for (const x of [6, 12]) rect(x, 8, 2, 3, ink)
      oval(10, 14, 4, 3, white)
      rect(8, 12, 4, 2, cocoa)
      rect(9, 14, 2, 1, cocoa)
      break
    case 'sack':
      rim(5, 2, 10, 6, cream, cocoa)
      oval(10, 12, 8, 7, cocoa)
      oval(10, 12, 7, 6, white)
      rect(5, 5, 10, 2, cherry)
      for (let i = 0; i < 3; i++) {
        rect(8, 9 + 2 * i, 2, 1, caramel)
        rect(10, 10 + 2 * i, 2, 1, caramel)
      }
      break
    case 'biscuits':
      for (const [x, y] of [
        [6, 7],
        [13, 13],
      ]) {
        disk(x, y, 5, cream, cocoa)
        for (const [i, j] of [
          [-2, -2],
          [1, -1],
          [-1, 2],
        ])
          rect(x + i, y + j, 1, 1, cocoa)
      }
      break
    case 'bowl':
      disk(10, 10, 8, sky)
      disk(10, 10, 6, cream, white)
      for (let i = 0; i < 8; i++) rect(10 + i, 8 - i, 2, 3, cocoa)
      oval(10, 10, 3, 2, caramel)
      rect(6, 13, 3, 1, white)
      break
    case 'roller':
      rect(1, 9, 18, 3, cocoa)
      rim(4, 6, 12, 9, caramel, cocoa)
      rect(5, 7, 10, 3, cream)
      rect(6, 7, 8, 1, white)
      break
    case 'blocks':
      for (const [i, color] of [blue, cherry, leaf, amber].entries()) {
        const x = 2 + (i % 2) * 8,
          y = 2 + (i >> 1) * 8
        rim(x, y, 8, 8, color)
        rect(x + 1, y + 1, 6, 1, '#ffffff70')
        rect(x + 3, y + 3, 2, 2, white)
      }
      break
    case 'gift':
      rim(2, 5, 16, 14, blue)
      rim(1, 4, 18, 5, sky)
      for (const x of [7, 13]) disk(x, 4, 3, lemon, amber)
      rect(9, 4, 3, 14, lemon)
      break
    case 'track':
      oval(10, 10, 9, 7, ink)
      oval(10, 10, 8, 6, steel)
      oval(10, 10, 5, 3, leaf)
      rect(9, 3, 4, 4, cherry)
      rect(10, 4, 2, 2, white)
      rect(6, 13, 4, 4, lemon)
      break
    case 'vacuum':
      for (const y of [4, 16]) {
        rect(13, y, 6, 1, ink)
        rect(15 + frame, y - 2, 1, 5, ink)
      }
      disk(9, 10, 9, ice)
      disk(9, 10, 7, steel, white)
      rim(11, 6, 5, 8, ink)
      for (const y of [7, 11]) rect(13, y, 1, 2, mint)
      disk(7, 10, 4, blue)
      rect(5 + frame, 9, 2, 2, white)
      break
    case 'creak':
      for (let i = 0; i < 3; i++) {
        const y = 1 + 6 * i
        rim(0, y, 20, 7, i === 1 ? amber : cream, cocoa)
        for (const x of [2, 17]) rect(x, y + 3, 1, 1, cocoa)
        rect(i * 3 + 4, y + 1, 6, 1, white)
      }
      for (const [x, y] of [
        [10, 3],
        [9, 6],
        [8, 8],
        [11, 9],
        [10, 12],
        [9, 14],
      ])
        rect(x, y, 2, 3, ink)
      break
    case 'gate':
    case 'closedGate':
    case 'warningGate':
      for (let side = 0; side < 2; side++) {
        const height = gateHeight(name, frame)
        rim(0, 0, 20, height, steel)
        rect(2, 1, 16, 1, ice)
        rim(6, 0, 8, 4, gateRim(height))
        if (height === 10)
          for (let i = 0; i < 4; i++) rect(i * 4 + 2, 6, 2, 3, ink)
        c.translate(20, 20)
        c.rotate(Math.PI)
      }
      break
    case 'belt':
      rect(0, 1, 20, 18, ink)
      for (let i = 0; i < 20; i += 4) {
        for (const y of [2, 16]) rect(i, y, 3, 2, steel)
        rect(i, 5, 3, 10, '#46416b')
      }
      for (const x of [2, 10])
        for (let i = 0; i < 5; i++) {
          rect(x + frame + i, 5 + i, 3, 1, mint)
          rect(x + frame + i, 14 - i, 3, 1, mint)
        }
      break
    case 'sensor':
      disk(7, 10, 6, steel)
      rim(14, 4, 5, 12, cherry)
      rim(4, 5, 12, 10, ice)
      rect(5, 11, 10, 3, steel)
      rect(7, 7, 4, 3, ink)
      rect(8, 8, 2, 1, cherry)
      break
    case 'passage':
    case 'revealed':
      rim(1, 1, 18, 18, cocoa)
      for (let i = 2; i < 18; i += 4) {
        rect(i, 2, 3, 16, caramel)
        rect(i + 1, 3, 1, 8, '#eba766')
      }
      if (name === 'revealed') {
        rim(4, 3, 12, 15, ink, lemon)
        for (let i = 0; i < 3; i++) rect(5, 8 + i * 3, 10, 2, steel)
      } else {
        rect(8, 3, 1, 12, lemon)
        disk(13, 11, 2, lemon)
      }
      break
    case 'armor':
      for (const x of [4, 11]) rim(x, 14, 5, 5, steel)
      rim(1, 9, 18, 6, ice)
      rim(5, 9, 10, 8, steel)
      rect(9, 13, 2, 3, lemon)
      oval(12, 3, 4, 3, berry)
      rect(9, 1, 5, 2, cherry)
      disk(10, 8, 6, ice)
      rim(4, 7, 12, 5, steel)
      for (const x of [6, 9, 12]) rect(x, 8, 2, 3, ink)
      break
    case 'fallen':
      for (const [x, y] of [
        [2, 2],
        [8, 15],
        [14, 3],
      ])
        rim(x, y, 5, 4, steel)
      disk(6, 12, 4, ice)
      rect(4, 12, 5, 1, ink)
      rect(13, 8, 2, 5, berry)
      break
    case 'moat':
      rect(0, 0, 20, 20, blue)
      for (let i = 0; i < 5; i++)
        rect((i * 3 + frame) % 14, i * 4 + 1, 5, 1, sky)
      break
    case 'bridge':
      for (let x = 0; x < 20; x += 4) {
        rim(x, 2, 4, 16, caramel, cocoa)
        rect(x + 1, 3, 1, 13, cream)
        for (const y of [1, 16]) rim(x, y, 4, 3, steel)
      }
      break
    case 'wet':
    case 'chocolate':
    case 'flour': {
      const wet = name === 'wet',
        brown = name === 'chocolate'
      const { edge, body } = flourColors(name)
      for (const inset of [0, 1]) {
        const color = inset ? body : edge
        oval(10, 10, 7 - inset, 8 - inset, color)
        oval(6, 13, 6 - inset, 4 - inset, color)
        oval(14, 8, 6 - inset, 4 - inset, color)
      }
      if (brown) {
        rim(5, 4, 9, 7, caramel, cocoa)
        for (const x of [6, 10]) for (const y of [5, 8]) rect(x, y, 3, 2, cocoa)
        rect(6, 14, 5, 1, caramel)
      } else if (wet) {
        for (const x of [3, 7])
          for (let i = 0; i < 6; i++) rect(x + i + frame, 12 - i, 2, 1, ice)
      } else {
        for (const [x, y] of [
          [1, 7],
          [4, 3],
          [17, 15],
          [8, 17],
          [12, 5],
          [6, 11],
        ]) {
          rect(x, y + 1, 2, 1, '#e1cdd4')
          rect(x, y, 2, 1, white)
        }
      }
      break
    }
    case 'jet':
      motif(c, 'nozzle')
      c.translate(5, 0)
      motif(c, 'drop')
      break
    case 'nozzle':
      disk(5, 10, 5, steel)
      rim(2, 6, 6, 8, amber)
      rect(3, 7, 4, 2, lemon)
      rect(3, 12, 4, 1, cocoa)
      rim(6, 5, 4, 10, amber)
      rect(7, 6, 2, 2, white)
      rect(9, 7, 1, 6, blue)
      break
    case 'drop':
      for (let i = 0; i < 4; i++) rect(9 - i, 4 + 2 * i, 2 + i * 2, 2, ink)
      disk(10, 12, 5, blue)
      for (let i = 0; i < 3; i++) rect(9 - i, 6 + 2 * i, 2 + i * 2, 2, sky)
      oval(10, 12, 3, 3, sky)
      rect(8, 10, 2, 3, ice)
      break
    case 'jetWarning':
      rim(8, 5, 4, 6, lemon)
      rim(8, 11, 4, 4, lemon)
      break
    case 'spray':
      rect(9, 6, 8, 8, blue)
      rect(10, 7, 7, 6, sky)
      for (const sign of [-1, 1]) {
        disk(11 + 2 * frame, 10 + sign * (6 + frame), 2, ice, blue)
        for (let i = 0; i < 5; i++) rect(13 + i, 9 + sign * (4 - i), 3, 2, ink)
      }
      rect(10, 8, 5, 4, blue)
      rect(10, 9, 8, 2, ice)
      for (let i = 0; i < 4; i++) rect(14 + i, 6 + i, 2, 8 - 2 * i, ice)
      break
    case 'drops':
      for (const y of [5, 15]) disk(12 + frame, y, 2, ice, blue)
      disk(16 + frame, 10, 2, sky, blue)
      break
    case 'tunnel':
      rect(0, 0, 20, 20, '#137ebacc')
      for (const y of [1, 17]) rect(0, y, 20, 2, mint)
      rect(0, 4, 20, 1, ice)
      rect(0, 15, 20, 1, sky)
      disk(12, 11, 3, sky, ice)
      disk(16, 7, 2, sky, ice)
      break
    case 'mouth':
      oval(10, 10, 8, 10, ink)
      oval(10, 10, 7, 9, mint)
      oval(10, 10, 5, 7, blue)
      for (let i = 0; i < 4; i++) {
        rect(7 + i, 6 + i, 3, 1, white)
        rect(7 + i, 13 - i, 3, 1, white)
      }
      break
    case 'car':
      for (const y of [3, 13]) for (const x of [3, 12]) rim(x, y, 5, 4, steel)
      rim(1, 5, 18, 10, cherry)
      rim(5, 5, 9, 10, sky)
      rect(7, 6, 4, 8, cherry)
      rect(8, 7, 2, 6, white)
      rect(11, 7, 1, 4, ice)
      for (const y of [6, 12]) rect(16, y, 2, 2, lemon)
      break
    case 'rails':
      for (let x = 1; x < 20; x += 5) rect(x, 1, 3, 18, cocoa)
      for (const y of [3, 14]) {
        rect(0, y, 20, 3, ink)
        rect(0, y, 20, 1, ice)
      }
      break
    case 'train':
    case 'wagon':
    case 'caboose':
      for (const y of [2, 14]) for (const x of [3, 13]) rim(x, y, 4, 4, steel)
      rect(0, 9, 20, 3, ink)
      rim(
        1,
        4,
        18,
        12,
        carColor(name),
      )
      if (name === 'train') {
        rim(1, 3, 8, 14, blue)
        rect(2, 5, 5, 2, sky)
        rect(10, 5, 1, 10, lemon)
        disk(14, 10, 4, ink, lemon)
        rect(13, 8, 2, 1, white)
        rect(17, 8, 2, 4, amber)
      } else {
        for (const x of [3, 8, 13]) rim(x, 6, 4, 8, cream)
      }
      break
    case 'spring':
    case 'landing':
      disk(10, 10, 10, name === 'spring' ? cherry : white)
      disk(10, 10, 7, name === 'spring' ? blue : leaf)
      if (name === 'landing') disk(10, 10, 4, amber, white)
      else
        for (let i = 0; i < 4; i++) {
          rect(6 + i, 9 - i, 2, 3, white)
          rect(12 - i, 9 - i, 2, 3, white)
        }
      break
    case 'blackout':
      rim(6, 12, 8, 7, steel)
      disk(10, 8, 7, ice)
      for (let x = 2; x < 17; x++) rect(x, 16 - x, 2, 3, cherry)
      break
    case 'rain':
      disk(10, 10, 9, mint)
      disk(10, 10, 7, lemon, blue)
      disk(10, 10, 6, amber, white)
      rect(8, 6, 4, 8, white)
      rect(6, 8, 8, 4, white)
      break
    case 'party':
      rect(10, 13, 1, 4, ink)
      rect(9, 16, 1, 3, ink)
      rect(8, 14, 5, 2, berry)
      oval(10, 8, 7, 7, ink)
      oval(10, 8, 6, 6, cherry)
      oval(9, 7, 5, 5, '#ff8498')
      rect(6, 5, 2, 3, white)
      rect(8, 4, 2, 1, white)
      break
    case 'confetti':
      for (let i = 0; i < 8; i++)
        rect(
          9 + Math.round(8 * Math.cos(i * 0.8)),
          9 + Math.round(8 * Math.sin(i * 0.8)),
          2,
          2,
          [cherry, lemon, mint][i % 3],
        )
      break
    case 'stop':
      disk(10, 10, 9, cherry, white)
      rect(4, 8, 12, 4, white)
      break
    case 'shadow':
      oval(10, 10, 10, 7, '#20163488')
      break
    case 'crossing':
      rim(0, 0, 20, 6, ink)
      for (let x = 1; x < 19; x += 3) rect(x, 1, 3, 4, x % 2 ? cherry : white)
      break
    case 'lane':
      for (const y of [2, 17]) {
        rect(0, y, 20, 1, ink)
        rect(3, y, 10, 1, white)
      }
      break
    case 'chevron':
      for (let i = 0; i < 5; i++) {
        rect(6 + i, 4 + i, 6, 3, ink)
        rect(6 + i, 13 - i, 6, 3, ink)
      }
      for (let i = 0; i < 5; i++) {
        rect(7 + i, 5 + i, 3, 1, white)
        rect(7 + i, 14 - i, 3, 1, white)
      }
      break
  }
}

export function paintMotif(c: Ctx, name: string, frame = 0) {
  c.save()
  c.translate(-20, -20)
  c.scale(2, 2)
  motif(c, name, frame)
  c.restore()
}

const props = [
  ...emblems,
  'creak',
  'gate',
  'closedGate',
  'sensor',
  'passage',
  'revealed',
  'armor',
  'fallen',
  'bridge',
  'nozzle',
  'drop',
  'jetWarning',
  'tunnel',
  'mouth',
  'chocolate',
  'flour',
  'car',
  'train',
  'wagon',
  'caboose',
  'rails',
  'spring',
  'landing',
  'party',
  'rain',
  'stop',
  'shadow',
  'crossing',
  'confetti',
  'lane',
  'chevron',
]
const animated = [
  'vacuum',
  'belt',
  'moat',
  'warningGate',
  'wet',
  'spray',
  'drops',
]
export function makeStamps(
  add: (key: string, name: string, frame: number) => void,
) {
  for (const name of props) add(name, name, 0)
  for (const name of animated)
    for (let i = 0; i < 3; i++) add(name + i, name, i)
}

// Leave the five hiding places and the interactive TV recognizable.
export function themedFurniture(
  c: Ctx,
  choice: number,
  kind: number,
  n: number,
) {
  const { style: theme, paint, displays: items, color } = houseArt(choice)
  if (!items.length || ![2, 3, 4, 8, 9, 10, 11, 13, 15, 17].includes(kind))
    return false
  const wide = kind === 8 || kind === 9 || kind === 10
  const { rect, rim } = brush(c)
  c.save()
  c.translate(-20, -20)
  c.scale(2, 2)
  rim(0, 0, wide ? 40 : 20, 20, color)
  for (let i = 0; i <= Number(wide); i++) {
    c.save()
    c.translate(i * 20, 0)
    rect(2, 2, 16, 15, theme === 'pastry' ? '#ffc88e' : '#ffffff45')
    rect(2, 17, 16, 1, '#00000055')
    c.save()
    c.translate(2, 1)
    c.scale(0.8, 0.8)
    motif(c, items[(n + i + kind) % items.length])
    c.restore()
    if (theme === 'water' || (theme === 'pastry' && wide)) {
      rect(1, 1, 18, 17, '#adfbff26')
      for (let j = 0; j < 5; j++) rect(2 + j, 7 - j, 2, 1, '#ffffffae')
    }
    if (theme === 'pastry' || theme === 'blocks') {
      for (let j = 0; j < 6; j++)
        rect(1 + j * 3, 16, 3, 3, j % 2 ? white : paint)
    }
    c.restore()
  }
  c.restore()
  return true
}

export function themedFloor(
  c: Ctx,
  theme: ReturnType<typeof houseArt>['style'],
  x: number,
  y: number,
  n: number,
) {
  const { rect } = brush(c)
  if (theme === 'metal') {
    rect(x, y, 40, 40, '#705d90')
    rect(x + 1, y + 1, 38, 38, n % 2 ? '#a58dc3' : '#9983b9')
    for (const dx of [3, 34])
      for (const dy of [3, 34]) rect(x + dx, y + dy, 3, 3, '#765d94')
    rect(x + 10, y + 2, 20, 2, '#c6bee3')
  } else if (theme === 'water') {
    rect(x, y, 40, 40, '#4badbc')
    for (let i = 0; i < 4; i++) {
      const u = x + (i % 2) * 20,
        v = y + Math.floor(i / 2) * 20
      rect(
        u,
        v,
        19,
        19,
        ['#62c6cd', '#74d5d9', '#69cbd7', '#80d9dd'][(n + i) % 4],
      )
      rect(u + 1, v + 1, 16, 2, '#c8ffff66')
    }
  } else if (theme === 'pastry') {
    rect(x, y, 40, 40, '#d58a77')
    rect(x + 1, y + 1, 38, 38, n % 2 ? '#ffddab' : '#ffa895')
    rect(x + 2, y + 2, 36, 2, '#ffffff77')
    for (const dx of [1, 35])
      for (const dy of [1, 35]) rect(x + dx, y + dy, 4, 4, '#a74550')
  } else {
    const swatches = ['#77cac7', '#85b3e2', '#f3bb81', '#e69494']
    const color = swatches[(n + (y / 40) * 3) % 4]
    rect(x, y, 40, 40, color)
    rect(x, y, 40, 2, '#ffffff66')
    rect(x, y, 2, 40, '#ffffff66')
    rect(x + 12, y, 16, 7, color)
    rect(x + 12, y + 6, 16, 2, '#ffffff66')
    rect(x, y + 12, 7, 16, color)
    rect(x + 6, y + 12, 2, 16, '#ffffff66')
  }
}

export function mechanismBadge(
  canvas: HTMLCanvasElement,
  kind: string,
  time = 0,
) {
  const c = canvas.getContext('2d')!
  c.clearRect(0, 0, canvas.width, canvas.height)
  c.save()
  c.translate(canvas.width / 2, canvas.height / 2)
  c.scale(canvas.width / 44, canvas.height / 44)
  if (kind === 'dog' || kind === 'sleep') {
    c.scale(0.65, 0.65)
    sleepingDog(c, Math.floor(time * 2) % 2)
  } else
    paintMotif(c, kind === 'clean' ? 'vacuum' : kind, Math.floor(time * 4) % 2)
  c.restore()
}

export function houseBadge(
  canvas: HTMLCanvasElement,
  choice: number,
  time = 0,
) {
  const { badge, paint, emblem } = houseArt(choice)
  const c = canvas.getContext('2d')!
  c.clearRect(0, 0, canvas.width, canvas.height)
  c.save()
  c.scale(canvas.width / 48, canvas.height / 48)
  const { rect, rim, oval } = brush(c)
  const roof = paint
  oval(24, 42, 23, 4, '#21183266')
  rim(5, 17, 38, 26, badge === 'castle' ? steel : cream)
  if (badge === 'castle') {
    for (const x of [3, 32]) {
      rim(x, 10, 13, 33, ice)
      for (let i = 0; i < 3; i++) rim(x + i * 5, 6, 3, 6, steel)
      rim(x, 15, 13, 4, steel)
    }
  } else {
    rim(33, 5, 6, 10, cocoa)
    for (let i = 0; i < 9; i++) {
      rect(17 - 2 * i, 3 + 2 * i, 14 + i * 4, 4, ink)
      rect(18 - 2 * i, 4 + 2 * i, 12 + i * 4, 2, roof)
    }
    for (let i = 0; i < 9; i++) rim(2 + i * 5, 19, 5, 6, i % 2 ? white : roof)
  }
  rim(18, 27, 12, 16, cocoa)
  rect(26, 34, 2, 2, lemon)
  for (const x of [7, 33]) {
    rim(x, 27, 8, 10, sky)
    rect(x + 1, 31, 6, 1, white)
    rect(x + 3, 28, 1, 8, white)
    oval(x + 4, 41, 6, 3, leaf)
    rect(x + 2, 39, 3, 2, mint)
  }
  c.translate(14, 5 + Math.round(Math.sin(time * 4)))
  motif(c, emblem)
  c.restore()
}
