import { objects, traps } from './catalog.generated.ts'
import { W, H, pos, type Game } from '../../../shared/domain/game'
import { themedFloor, themedFurniture, houseArt } from './house-art'
import { brush, S } from './brush'
import { RoomKind, Tile } from '../../../shared/domain/tiles'

function threadColor(kind: number) {
  if (kind === RoomKind.lounge) return '#9e494f'
  if (kind === RoomKind.study) return '#327477'
  return '#536a91'
}

// Wall boxes are flush along their axis and 34 px (open side) or 3 px across it.
function wallOffset(across: boolean, d: number) {
  if (!across) return 0
  return d > 0 ? 34 : 3
}

function cakeColor(style: string, i: number) {
  if (style === 'pastry') return i % 2 ? '#f88a8e' : '#ffebc5'
  return ['#f86469', '#44aedd', '#efbe57', '#53bc99'][i]
}

export function paintRoom(c: CanvasRenderingContext2D, g: Game) {
  const { box, dot, ink, panel, text } = brush(c)
  function furniture(kind: number) {
    switch (kind) {
      case Tile.plant:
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
      case Tile.shelf:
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
      case Tile.stove:
        panel(-20, -20, 40, 40, '#e7ddd0')
        for (const x of [-9, 9])
          for (const y of [-9, 9]) {
            dot(x, y, 7, ink)
            dot(x, y, 4, '#665566')
          }
        break
      case Tile.bed:
        panel(-20, -20, 80, 40, '#945844')
        panel(-16, -16, 72, 32, '#eee4c6')
        panel(-14, -14, 18, 28, '#fff7e2')
        panel(6, -16, 50, 32, '#638ad0')
        box(10, -14, 4, 28, '#aad4ff')
        break
      case Tile.sofa:
        panel(-20, -20, 80, 40, '#9b393e')
        for (let x = -12; x < 50; x += 32) panel(x, -9, 32, 25, '#db685a')
        for (const x of [-20, 50]) panel(x, -16, 11, 34, '#bd4f46')
        break
      case Tile.wardrobe:
        panel(-20, -20, 80, 40, '#83402f')
        for (const x of [-17, 20]) {
          panel(x, -17, 37, 34, '#b7673c')
          dot(x + 18, 0, 4, '#ffd56d')
        }
        break
      case Tile.bath:
        panel(-20, -20, 80, 40, '#eee7ce')
        panel(-12, -16, 46, 32, '#85c5c6')
        dot(39, 7, 6, '#f9ffff')
        dot(44, -5, 9, 'white')
        dot(50, 5, 5, '#cce8fa')
        break
      case Tile.lamp: // lamp
        panel(-18, -18, 36, 36, '#aa6545')
        dot(0, 0, 14, '#754239')
        dot(0, 0, 12, '#ffc056')
        dot(0, 0, 8, '#fff6bb')
        break
      case Tile.sink: // sink
        panel(-20, -20, 40, 40, '#eee8d7')
        panel(-14, -10, 28, 24, '#95c5cf')
        dot(0, 5, 3, '#507488')
        box(-3, -16, 6, 12, '#607784')
        box(-2, -15, 3, 10, '#edfaff')
        break
      case Tile.fridge: // fridge
        panel(-20, -20, 40, 40, '#b3c9ce')
        box(-18, 10, 36, 3, '#586074')
        box(-12, 13, 16, 3, 'white')
        box(3, -9, 10, 13, '#fff2a1')
        dot(8, -9, 3, '#e25346')
        break
      case Tile.tv: // TV
        panel(-20, -20, 80, 40, '#955239')
        panel(-16, -11, 72, 21, '#2b405b')
        box(-10, -7, 34, 3, '#6885a4')
        dot(49, 4, 2, '#90efc3')
        break
      case Tile.counter: // counter
        panel(-20, -20, 40, 40, '#c27d48')
        panel(-15, -12, 30, 22, '#ecc279')
        dot(0, 0, 7, '#c83b37')
        dot(4, -6, 4, '#649746')
        break
      case Tile.toilet: // toilet
        panel(-15, -19, 30, 14, '#c7dce4')
        dot(0, 4, 15, ink)
        dot(0, 4, 13, '#f9ffff')
        dot(0, 4, 8, '#90b8cd')
        break
      case Tile.cabinet:
        panel(-19, -18, 38, 36, '#306477')
        panel(-13, -12, 26, 26, '#62a2a3')
        for (const x of [-19, 11]) panel(x, -14, 8, 30, '#468586')
        break
      case Tile.table:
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
      case Tile.desk:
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
    const art = houseArt(g.theme)
    const style = art.style
    const wall = g.secret ? '#47336a' : art.wall
    const planks = g.secret
      ? ['#efc477', '#eab463', '#ffdb95', '#f1b85e']
      : art.planks
    const { tiles, rooms, up, down } = g.floor
    for (let n = 0; n < tiles.length; n++) {
      const x = (n % W) * S,
        y = Math.floor(n / W) * S,
        kind = rooms[n]
      if (!g.secret && style !== 'wood' && style !== 'stone') {
        themedFloor(c, style, x, y, n)
      } else if (!g.secret && (kind === RoomKind.kitchen || kind === RoomKind.bathroom)) {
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
        if (style === 'stone') {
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
      if (
        !g.secret &&
        planks.length > 0 &&
        (kind === RoomKind.bedroom ||
          kind === RoomKind.lounge ||
          kind === RoomKind.study)
      ) {
        const thread = threadColor(kind)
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
                x + wallOffset(!horizontal, d),
                y + wallOffset(horizontal, d),
                horizontal ? 40 : 3,
                horizontal ? 3 : 40,
                '#ffdb98',
              )
            }
        }
      }
      if (tiles[n - 1] === Tile.wall) box(x, y, 6, S, '#381c2538')
      if (tiles[n - W] === Tile.wall) box(x, y, 40, 8, '#381c2538')
    }
    for (let n = 0; n < tiles.length; n++) {
      const v = tiles[n],
        x = (n % W) * S,
        y = Math.floor(n / W) * S
      if (v === Tile.wall) {
        box(x, y, S, S, '#262035')
        box(x + 4, y + 3, 32, 31, wall)
        if (tiles[n + 1] === Tile.wall) box(x + 34, y + 3, 12, 31, wall)
        if (tiles[n + W] === Tile.wall) box(x + 4, y + 32, 32, 14, wall)
        if (n < W || n >= W * (H - 1)) {
          if ((n % W) % 6 === 3) {
            panel(x + 2, y + 10, 36, 19, '#88bdcf')
            box(x + 18, y + 11, 4, 17, ink)
          }
        }
      }
      if (
        v === Tile.wall &&
        n >= W &&
        n < W * (H - 1) &&
        tiles[n - 1] === Tile.wall &&
        tiles[n + 1] === Tile.wall &&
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
      if (v === Tile.wall && (style === 'pastry' || style === 'blocks')) {
        for (let i = 0; i < 4; i++) {
          const color = cakeColor(style, i)
          box(
            x + 5 + i * 8,
            y + 4,
            7,
            style === 'pastry' ? 7 + (i % 2) * 3 : 7,
            color,
          )
          box(x + 6 + i * 8, y + 5, 4, 2, '#fff9dd99')
        }
      }
      if (v === Tile.wall && style === 'water' && tiles[n + 1] === Tile.wall) {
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
        v === Tile.wall &&
        n >= W &&
        n < W * (H - 1) &&
        tiles[n - W] === Tile.wall &&
        tiles[n + W] === Tile.wall &&
        Math.floor(n / W) % 4 === 2
      ) {
        if (style === 'stone') {
          panel(x + 9, y + 1, 22, 33, '#98283f')
          for (const dx of [13, 19, 25]) box(x + dx, y + 10, 3, 6, '#ffcb47')
          box(x + 13, y + 16, 15, 5, '#ffcb47')
        }
        if (style === 'metal') {
          panel(x + 7, y + 7, 26, 22, '#9ee1f8')
          box(x + 19, y + 3, 2, 5, ink)
          dot(x + 20, y + 3, 3, '#ffc237')
          for (const a of [13, 23]) box(x + a, y + 13, 4, 5, ink)
          box(x + 16, y + 21, 8, 2, ink)
        }
      }
      if (v > Tile.wall) {
        c.save()
        c.translate(x + 20, y + 20)
        if (!themedFurniture(c, g.theme, v, n)) {
          if (tiles[n + W] === Tile.wall && v !== Tile.table) c.scale(1, -1)
          if (v === Tile.bed && tiles[n + 2] === Tile.wall) {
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
  }
  function drawObjects(g: Game) {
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
      text(objects[g.items.key.id].icon, 0, 0, 22)
    })
    put(f.banana, () => {
      dot(0, 0, 17, '#23684b')
      text(traps[g.items.banana.id].icon, 0, 0, 23)
    })
    for (const n of f.peels)
      put(n, () => {
        dot(0, 0, 16, '#bf5727')
        text(traps[g.items.banana.id].icon, 0, 0, 21)
      })
  }

  decorate(g)
  drawObjects(g)
}
