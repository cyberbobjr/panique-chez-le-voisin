import type { Game } from '../../../shared/domain/game'
import { brush } from './brush'
import { residents, species, outfits } from './catalog.generated.ts'
import type { Kind } from '../../../shared/domain/neighbors'
import { neighborSprite, sign } from './neighbor-art'
export const animalArt = Object.values(species)
const costumeArt = Object.values(outfits)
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
export const tails = ['tail', 'mouse', 'monkey', 'fox', 'puff', 'panda']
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
export const palette: Record<string, string> = {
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
function sprite(
  c: CanvasRenderingContext2D,
  rows: string[],
  x: number,
  y: number,
) {
  const { box } = brush(c)

  rows.forEach((row, j) =>
    [...row].forEach((v, i) => {
      if (v !== ' ') box(x + i * 3 - 22, y + j * 3 - 18, 3, 3, palette[v])
    }),
  )
}
function costume(
  c: CanvasRenderingContext2D,
  id: number,
  x: number,
  y: number,
) {
  const { box, dot, panel, ink } = brush(c)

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
export function character(
  c: CanvasRenderingContext2D,
  animal: number,
  id: number,
  x: number,
  y: number,
) {
  const face = faces[animalArt[animal].style] ?? raccoon
  sprite(c, face, x, y - (face.length - raccoon.length) * 3)
  costume(c, costumeArt[id].style, x, y)
}
export function preview(canvas: HTMLCanvasElement, id: number, animal = 0) {
  const c = canvas.getContext('2d')!
  c.clearRect(0, 0, 72, 64)
  character(c, animal, id, 36, 38)
}
let expression = ''
function expressionOf(g: Game) {
  if (g.hidden) return 'sleep'
  if (g.chased) return 'scared'
  if (g.heard || g.owners.some((o) => o.ez === g.z && o.notice > 0)) {
    return 'alert'
  }
  return g.flash > 0 ? 'happy' : 'normal'
}
export function playerPortrait(g: Game) {
  const next = expressionOf(g)
  if (next + g.animal + ':' + g.costume === expression) return
  expression = next + g.animal + ':' + g.costume
  const c = document
    .querySelector<HTMLCanvasElement>('#face')!
    .getContext('2d')!
  const { box, ink } = brush(c)
  c.clearRect(0, 0, c.canvas.width, c.canvas.height)
  c.save()
  c.translate(5, 12)
  character(c, g.animal, g.costume, 24, 21)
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
}
export function classic(c: CanvasRenderingContext2D, second: boolean) {
  const { dot, ink } = brush(c)

  dot(0, 5, 19, ink)
  dot(0, 5, 16, second ? '#7546d2' : '#c54846')
  sprite(c, second ? secondOwner : neighbor, 0, -3)
}

export function portrait(
  canvas: HTMLCanvasElement,
  id: Kind,
  time: number,
  mystery = false,
) {
  const c = canvas.getContext('2d')!
  const { box, text } = brush(c)
  c.clearRect(0, 0, canvas.width, canvas.height)
  c.save()
  c.scale(canvas.width / 88, canvas.height / 88)
  const kind = residents[id].style
  const step = Math.floor(time * (kind === 'athlete' ? 7 : 4)) % 2
  const cycle = time % 3
  const sleeping = kind === 'sleeper' && cycle < 2.4
  c.translate(44, 49 + Math.round(2 * Math.sin(time * 5)))
  if (kind === 'classic') {
    c.save()
    c.translate(1 / 3, 0)
    c.scale(4 / 3, 4 / 3)
    classic(c, false)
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
}
