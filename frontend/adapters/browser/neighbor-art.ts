import type { residents } from './catalog.generated.ts'
type Kind = (typeof residents)[keyof typeof residents]['style']

type Context = CanvasRenderingContext2D
type Drawing = readonly string[]
type Role = Exclude<Kind, 'classic'>

// A 21 × 22 grid for both the board and the large portraits.
const colors: Record<string, string> = {
  k: '#211832',
  w: '#fff9dc',
  e: '#ffffff',
  l: '#b3c9f0',
  d: '#636493',
  b: '#773933',
  o: '#c86533',
  y: '#ffb434',
  g: '#ffe675',
  s: '#ffbe88',
  h: '#fe966e',
  c: '#b36043',
  a: '#e38a55',
  p: '#ff807d',
  r: '#ee4344',
  m: '#b52856',
  f: '#ff65ac',
  v: '#9250cb',
  n: '#523293',
  u: '#3868c9',
  i: '#59befb',
  j: '#77ffe4',
  z: '#afeaff',
}
function pixels(c: Context, art: Drawing, x: number, y: number, size = 1) {
  art.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      if (row[i] === ' ') continue
      c.fillStyle = colors[row[i]]
      c.fillRect(x + i * size, y + j * size, size, size)
    }
  })
}
const pajamas = [
  '     kkkkkkk',
  '   kkiiwwiiik',
  '  kiiiwwiiiuik',
  ' kiiuuuiiuuuiik',
  ' kwwwwwwwwwwwkik',
  ' kbboooobbbobk kk',
  ' kssssssssssskkwwk',
  ' ksssssssssssk kk',
  'khssssssssssshk',
  ' kppsssssssppk',
  ' ksssskkkssssk',
  '  khssskssshk',
  '   kkhhhhhkk',
  ' kkuwkkkkkwukk',
  'kiuwiuwiuwiuuik',
  'kiuwiuwkwiuwuik',
  'kuuwiuwiuwiwuuk',
  '  kwiiwkwiiwk',
  '  kkkkkkkkkkk',
]
const trench = [
  '    kkkkkkk',
  '   kyyooyyok',
  '  koyyggyyook',
  '  koobbbbbbbk',
  ' kkkkggyyookkk',
  'kyyyyyyyyyyyook',
  ' kkkkkkkkkkkkk',
  ' kbsssssssssbk',
  ' ksbkkssskbssk',
  'khskwkssskwkshk',
  ' kskkkssskkksk',
  ' kssshhhhhsssk',
  '  khssmmmsshk',
  '   kkhhhhhkk',
  ' kkgykkmkkoykk',
  'kyoyybrrrbyyoak',
  'kyoyyobmbyyyoak',
  'kbooyyybyyyooak',
  '  kkkkkkkkkkk',
]
const jersey = [
  '    kkk kkk',
  '  kkbbbkbbbk',
  ' kbboobbbbobkk',
  ' kobbobbbbbbbk',
  'krrrrrrrrrrrrrk',
  'kwwwwwwwwwwwwwk',
  'krrrrrrrrrrrrrk',
  ' kbbaaaaaaabbk',
  ' kabbbaaaabbak',
  'kcakwkaaakwkack',
  ' kakkkaaakkkak',
  ' kaaccwwwccaak',
  '  kcaawwwaack',
  '   kkccccckk',
  ' kkwrkkkkkrwkk',
  'kaazrrwwwrrzaak',
  'kaazrrrrrrrzaak',
  ' kkwrrrrrrrwkk',
  '   kkkkkkkkk',
]
const bun = [
  '     kkkkk',
  '    kewwwlk',
  '    kwlllldk',
  '  kkkrfffrkkk',
  ' kewwwwwwllldk',
  'kwwwlllwwlllldk',
  'kelllsslllldldk',
  'kllssssssssdldk',
  'kldsssssssssdkk',
  'klssssssssssslk',
  'kgsssssssssssgk',
  ' kppsssssssppk',
  '  khssmmmsshk',
  '   kkhhhhhkk',
  ' kkvekkkkkevkk',
  'kfvfewewewefvfk',
  'kfvffffgfffvvfk',
  ' knfffgffffvnk',
  '  kkkkkkkkkkk',
]
const overalls = [
  '    kkkkkkk',
  '   kyygggyyk',
  '  kyggygyyyyk',
  '  kygyygyyyok',
  ' kyyyyyyyyyyok',
  'kgggggggggyyyok',
  ' kkkkkkkkkkkkk',
  ' koobaaabaabok',
  ' kabbbaaaabbak',
  'kcakwkaaakwkack',
  ' kakkkaaakkkak',
  ' kaccbbbbbccak',
  '  kbbbowwbbbk',
  '   kkbbbbbkk',
  ' kkyukkkkkuykk',
  'kgygiuyyyuiggyk',
  'kyyugiiiiiguoyk',
  'kouuiuuuuuiuuok',
  '  kuuiiiiiuuk',
  '   kkkkkkkkk',
]
const clothes = {
  sleeper: pajamas,
  detective: trench,
  athlete: jersey,
  grandma: bun,
  handyman: overalls,
}

const glasses = [
  ' nnnn   nnnn',
  'newzznnnzzwen',
  'nwkkznsnzkkwn',
  'nzkkznsnzkkzn',
  ' nnnn   nnnn',
]
const magnifier = [
  '  kkkk',
  ' kzzezk',
  'kzezzzzk',
  'kezzzzik',
  'kzzzziik',
  ' kziiikk',
  '  kkkkykk',
  '      koyk',
  '       kk',
]
const toolbox = [
  '   kkkk',
  '  kwwwwk',
  ' kkkkkkkk',
  'kprrrrrrmk',
  'krrrwwrrmk',
  'kmmmyymmmk',
  'krrrrrrrmk',
  ' kkkkkkkk',
]
const hand = [' kk', 'kssk', 'khhk', ' kk']
const hound = [
  '    kkkkkkk',
  '  kkyyywyyykk',
  ' kbyyywwwyyybk',
  ' kooyywwwyyook',
  'kboyywwwwwyyobk',
  'kbyykkwwwkkyybk',
  'kcykekwwwkekyck',
  'kbykkkwwwkkkybk',
  ' kyywwkkkwwyyk',
  ' kowwwkdkwwwok',
  '  kwwkkkkkwwk',
  '   kwwkkkwwk',
  '    kkkkkkk',
]
const ear = [' kk', 'kook', 'kock', 'kcbk', 'kbbk', 'kbbk', 'kbbk', ' kk']
const tail = ['   kk', '  kwwk', '  kwyk', ' kyok', 'kyok', ' kk']
// Curled up with paws under the chin. The back rises while the eyes stay shut.
export function sleepingDog(c: Context, step: number) {
  c.save()
  c.scale(3, 3)
  pixels(
    c,
    [
      '    kkkkkkkk',
      '  kkyyyyyyyykk',
      ' kyyoooyyyyyyyk',
      'kyyoooyyywwwwyyk',
      'kyyyoyyywwwwwwyk',
      'kyyyyyywwwwwwwwk',
      'kyyyyywwwwwwwwwk',
      ' kyyyywwwwwwwwk',
      '  kkkkkkkkkkkk',
    ],
    -5,
    -8 - step,
  )
  pixels(c, tail, 5, 0)
  pixels(c, hound, -9, -6)
  pixels(c, ['yyywwwyyy', 'yyywwwyyy', 'kkkwwwkkk'], -6, -1)
  pixels(c, ear, -11, -3)
  pixels(c, ear, 4, -3)
  for (const x of [-7, 0]) pixels(c, [' kkk', 'kwlwk', ' kkk'], x, 5)
  c.restore()
}
function puppy(c: Context, step: number, action: boolean) {
  const sniff = action ? 2 : 0
  pixels(c, tail, 15, 10 + step * 2)
  pixels(
    c,
    [' kkkkkkkkk', 'koyywwwyyok', 'kyyywwwyyyk', 'kywwwwwwwyk', ' kwkkkkkwk'],
    5,
    14,
  )
  for (const x of [5, 12])
    pixels(
      c,
      [' kkk', 'kwwwk', 'kwlwk', ' kkk'],
      x,
      16 + (step ^ (x === 5 ? 1 : 0)),
    )
  pixels(c, ['krrrrrrrk', 'krrgygrrk', ' kkgggkk', '   kkk'], 6, 13 + sniff)
  pixels(c, hound, 3, 1 + sniff)
  pixels(c, ear, 1, 3 + step + sniff)
  pixels(c, ear, 16, 3 + step + sniff)
  if (action) {
    pixels(c, [' kkkkk', 'kddkkk', 'kkkkkk', ' kkkk'], 8, 11 + step)
  } else {
    pixels(c, ['kpppk', ' krk', '  k'], 8, 12 + step)
  }
}

// The second pose carries the action: closing eyes, lifting a lens or glasses,
// panting, lifting a toolbox, or lowering a nose to the floor.
export function neighborSprite(
  c: Context,
  kind: Role,
  step: number,
  action: boolean,
) {
  c.save()
  c.translate(-31, -31)
  c.scale(3, 3)
  const put = (rows: Drawing, x: number, y: number) => pixels(c, rows, x, y, 1)
  if (kind === 'dog') puppy(c, step, action)
  else {
    const foot =
      kind === 'athlete'
        ? ['kwrrk', 'kwwwk', 'kkkkk']
        : ['kkkk', 'kddk', 'kkkk']
    for (const x of [5, 12]) put(foot, x, 18 + (step ^ (x === 5 ? 1 : 0)))
    const y = kind === 'handyman' ? 0 : 1
    put(clothes[kind], 3, y)
    if (kind === 'sleeper') {
      put(action ? ['sssssss', 'kkk kkk'] : ['kwk kwk', 'kkk kkk'], 7, 8)
    } else if (kind === 'detective') {
      put(magnifier, action ? 10 : 11, (action ? 7 : 11) + step)
    } else if (kind === 'grandma') {
      put(glasses, 4, action ? 7 : 8)
      if (action) put(hand, 15, 10 + step)
    } else if (kind === 'handyman') {
      put(toolbox, 11, (action ? 10 : 13) - step)
    } else if (kind === 'athlete') {
      put(['krrk', ' krrk', '  kk'], 0, 6 + step)
      if (action) put(['kkk', 'kpk'], 9, 12)
    }
  }
  c.restore()
}

// A small, language-independent pictogram above each action.
const signs = {
  sleep: [
    '        kkkkkkkk',
    '        kzzzzzzk',
    '        kkkkzzkk',
    'kkkkkkk   kkzkk',
    'kzzzzzk  kkzkk',
    'kkkkzkk kkzzkkkk',
    '  kkzk  kzzzzzzk',
    ' kkzkkk kkkkkkkk',
    'kzzzzzk',
    'kkkkkkk',
  ],
  wake: [
    '      kkk',
    ' kk  kyyyk  kk',
    'kyyk kyyyk kyyk',
    ' kyykkyyykkyyk',
    '  kykkyyykkyk',
    '   kk kkk kk',
    '      kyk',
    '      kkk',
  ],
  ready: [
    'kkkk   kkkk',
    'kggyk  kggyk',
    ' kggyk  kggyk',
    '  kggyk  kggyk',
    '   kggk   kggk',
    '  kggyk  kggyk',
    ' kggyk  kggyk',
    'kggyk  kggyk',
    'kkkk   kkkk',
  ],
  recover: [
    '    kk',
    '   kzzk',
    '   kzik',
    '  kzzzik',
    ' kzzezzik',
    'kzzezzzik',
    'kzezzzziik',
    'kzzzzziiik',
    ' kziiiiik',
    '  kkkkkk',
  ],
  inspect: [
    '    kkkkk',
    '  kkyyyyykk',
    ' kywwwwwwwyk',
    'kywwkkkkkwwyk',
    'kywwkekkkwwyk',
    'kywwkkkkkwwyk',
    ' kywwwwwwwyk',
    '  kkyyyyykk',
    '    kkkkk',
  ],
  repair: [
    '        kk',
    '       kzk kk',
    '      kzzkkzk',
    '      kzzzzzk',
    '     kziiizk',
    '    kziikkk',
    '   kziik',
    '  kziik',
    ' kziik',
    'kziik',
    'kiik',
    ' kk',
  ],
  bark: [
    ' kk  kkkkk  kk',
    'kgyk krrrk kygk',
    ' kgykkrrrkkygk',
    '  kk krrrk kk',
    'kkkk  krk  kkkk',
    'kggk  kkk  kggk',
    'kkkk       kkkk',
    '  kk krrrk kk',
    ' kgykkrrrkkygk',
    'kgyk kkkkk kygk',
    ' kk         kk',
  ],
  treat: [
    '  kk      kk',
    ' kywk    kwyk',
    ' kywwkkkkwwyk',
    '  kywwwwwwyk',
    ' kyggggggggyk',
    ' kyykkkkkkyyk',
    '  kk      kk',
  ],
  footprint: [
    '  kk kk',
    ' kppkppk',
    'kkppkppkk',
    'kpk k kpk',
    'kk kkk kk',
    '  kpppk',
    ' kpppppk',
    ' kmmkmmk',
    '  kk kk',
  ],
  scent: [
    '      kk',
    ' kk  kjk',
    'kjk  kjjk',
    'kjjk  kjk',
    ' kjk  kjk',
    ' kjk kjjk',
    'kjjk kjk',
    'kjk   kk',
    ' kk',
  ],
  rush: [
    '  kkkkkkkk',
    '  keeeeeek',
    '  kkkkkkkk',
    'kkkkkkk',
    'keeeeek',
    'kkkkkkk',
  ],
} satisfies Record<string, Drawing>
export type Sign = keyof typeof signs
export const signNames = Object.keys(signs) as Sign[]
const floured = signs.footprint.map((row) =>
  row.replaceAll('p', 'e').replaceAll('m', 'l'),
)
const sticky = signs.footprint.map((row) =>
  row.replaceAll('p', 'c').replaceAll('m', 'b'),
)
export function paw(c: Context, flour: boolean) {
  pixels(c, flour ? floured : sticky, -9, -9, 2)
}
export function sign(c: Context, key: Sign) {
  const size = key === 'footprint' || key === 'scent' ? 2 : 3
  const rows = signs[key]
  const width = Math.max(...rows.map((row) => row.length))
  pixels(
    c,
    rows,
    -Math.floor((size * width) / 2),
    -Math.floor((size * rows.length) / 2),
    size,
  )
}
