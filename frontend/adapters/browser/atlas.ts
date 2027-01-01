import { powers } from '../../../shared/domain/catalog.generated.ts'
import { animals, costumes } from '../../../shared/domain/profile'
import { kinds } from '../../../shared/domain/neighbors'
import { powerIds } from '../../../shared/domain/supplies'
import { powerIcon } from './power-icons'
import { residents } from './catalog.generated.ts'
import {
  neighborSprite,
  sign,
  signNames,
  sleepingDog,
  paw,
} from './neighbor-art'
import { makeStamps, paintMotif } from './house-art'
import { character, classic, palette } from './portraits'
import { S, brush } from './brush'
export const fillColors = [
  '#ff342c77',
  '#c297ff70',
  '#ffce276e',
  '#dbb4ffa6',
  '#ffed97aa',
]
export const lineColors = ['#ff4933', '#cda5ff', '#ffd64b']

type Bake = (key: string, w: number, h: number, paint: () => void) => void
export function prepare(c: CanvasRenderingContext2D, bake: Bake) {
  const { ink, box, panel, dot, text } = brush(c)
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
  function neighborSprites() {
    for (const second of [false, true])
      bake(second ? 'second' : 'first', 54, 54, () => classic(c, second))
    for (const kind of new Set(kinds.map((id) => residents[id].style))) {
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
  const diameter = Math.ceil(powers.magnet.effect.range * S * 2) + 10
  bake('magnet', diameter, diameter, () => {
    c.strokeStyle = '#c576fc'
    c.lineWidth = 3
    c.beginPath()
    c.arc(0, 0, powers.magnet.effect.range * S, 0, 7)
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
      text(powerIcon(item), 0, 0, 22)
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
        character(c, animal, id, 0, 0),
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
