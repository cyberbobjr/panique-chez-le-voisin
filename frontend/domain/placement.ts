import { W, cell, distance, paths, pos, start, type Game } from './game.ts'
import { settings } from './settings.ts'

export type Device =
  | 'vacuum'
  | 'creak'
  | 'gate'
  | 'belt'
  | 'sensor'
  | 'passage'
  | 'armor'
  | 'bridge'
  | 'wet'
  | 'jet'
  | 'tunnel'
  | 'chocolate'
  | 'flour'
  | 'car'
  | 'train'
  | 'spring'
export type Mechanism = {
  kind: Device
  n: number
  cells: number[]
  p: Game['p']
  angle: number
  phase: 'idle' | 'warning' | 'active' | 'recovery' | 'open' | 'fallen'
  t: number
  pulse: number
  temporary?: boolean
  trips?: number
}

function device(kind: Device, cells: number[], direction = 1): Mechanism {
  const n = kind === 'train' ? cells[Math.floor(cells.length / 2)] : cells[0]
  const angle =
    direction === W
      ? Math.PI / 2
      : direction === -W
        ? -Math.PI / 2
        : direction === -1
          ? Math.PI
          : 0
  return { kind, n, cells, p: pos(n), angle, phase: 'idle', t: 0, pulse: 0 }
}

// Candidate order depends only on the house and floor. Rejecting a layout
// never consumes a draw from the furniture, residents or event streams.
function candidates(g: Game, z: number) {
  const f = g.floors[z],
    a = f.fun
  const used = new Set([
    ...f.items.keys(),
    ...f.webs,
    ...f.vents,
    ...f.tvSpots,
    f.key,
    f.chest,
    f.banana,
    a.alarm,
    a.toy,
    a.box,
    a.tv,
    a.gold,
    a.soap,
    a.door,
    a.mate,
    a.decoy,
    a.puddle,
    ...f.peels,
  ])
  if (!z) {
    // The cast also depends on the previous house. Reserve the possible
    // dog's locations even if it is absent so the seed suffices on reload.
    for (const n of Object.values(g.dogSites)) used.add(n)
    for (const o of g.owners) used.add(cell(o.enemy.x, o.enemy.y))
  }
  const entrances = [start, start - W, f.up, f.down].map(pos)
  const safe = (n: number, radius: number) =>
    entrances.every((p) => distance(p, pos(n)) > radius)
  const free = f.tiles.flatMap((v, n) =>
    !v && !used.has(n) && safe(n, 2.1) ? [n] : [],
  )
  let state = g.seed ^ Math.imul(0x9e3779b9, z + 41)
  for (let i = free.length - 1; i > 0; i--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    const j = Math.floor((state / 4294967296) * (i + 1))
    ;[free[i], free[j]] = [free[j], free[i]]
  }
  return { free, safe }
}

function hides(g: Game, z: number, n: number) {
  return [1, -1, W, -W].some((d) =>
    [5, 6, 7, 12, 16].includes(Math.abs(g.floors[z].tiles[n + d])),
  )
}

function lane(available: Set<number>, n: number, d: number, length: number) {
  const cells = [n]
  for (let k = 1; k < length; k++) {
    if (!available.has(n + k * d)) return
    cells.push(n + k * d)
  }
  return cells
}

export function addVacuum(g: Game, z: number, n: number) {
  const devices = g.mechanisms[z]
  const { free } = candidates(g, z)
  // Prefer the event's spawn. Another clear aisle is a deterministic fallback.
  const available = new Set(
    free.filter(
      (v) =>
        !hides(g, z, v) &&
        !devices.some((m) => m.cells.includes(v)) &&
        (z || v !== g.neighborhood.treat) &&
        [g, g.peer].every(
          (p) => !p || p.z !== z || distance(p.p, pos(v)) > 1.5,
        ),
    ),
  )
  for (const length of [4, 3, 2]) {
    for (const first of [n, ...available]) {
      if (!available.has(first)) continue
      for (const d of [1, -1, W, -W]) {
        const cells = lane(available, first, d, length)
        if (!cells) continue
        const m = device('vacuum', cells, d)
        m.temporary = true
        devices.push(m)
        return m
      }
    }
  }
}

export function install(g: Game, z: number) {
  const list: Mechanism[] = []
  if (g.generator === 1) return list
  const f = g.floors[z],
    plan = f.tiles.slice()
  const { free, safe } = candidates(g, z)
  const available = new Set(free)
  const { range, density } = settings(g)
  const add = (kind: Device, cells: number[], d = 1) => {
    for (const n of cells) available.delete(n)
    list.push(device(kind, cells, d))
  }
  const dirs = [1, W, -1, -W]
  const single = (kind: Device, accept = (_n: number) => true) => {
    for (const n of available) {
      if (!f.rooms[n] || !accept(n)) continue
      for (const d of dirs) {
        if (f.tiles[n + d] || f.tiles[n - d]) continue
        add(kind, [n], d)
        return
      }
    }
  }
  // Stronger than checking just the coins: when all barriers are closed,
  // every other floor cell must remain reachable without a special action.
  const detour = (cells: number[]) => {
    for (const n of cells) plan[n] = 1
    const route = paths(plan, start)
    if (plan.every((v, n) => v || route[n] >= 0)) return true
    for (const n of cells) plan[n] = 0
    return false
  }
  const barrier = (kind: 'gate' | 'bridge') => {
    for (const n of available) {
      if (f.rooms[n]) continue
      for (const d of [1, W]) {
        if (!available.has(n + d) || f.rooms[n + d] || !detour([n, n + d]))
          continue
        add(kind, [n, n + d], d)
        return
      }
    }
  }
  const line = (kind: Device, longest: number, shortest: number) => {
    for (let length = longest; length >= shortest; length--) {
      if (kind === 'train' && length % 2 === 0) continue
      for (const n of available) {
        for (const d of dirs) {
          const cells = lane(available, n, d, length)
          if (!cells) continue
          if (
            (kind === 'vacuum' || kind === 'car') &&
            cells.some((v) => hides(g, z, v))
          )
            continue
          if (
            kind === 'spring' &&
            cells.some((v) => !f.rooms[v] || hides(g, z, v))
          )
            continue
          if (kind === 'train') {
            const mid = cells[(length - 1) / 2],
              side = Math.abs(d) === W ? 1 : W
            if (f.tiles[mid - side] || f.tiles[mid + side] || !detour([mid]))
              continue
          }
          if (
            kind === 'tunnel' &&
            length > 3 &&
            f.rooms[n] === f.rooms[cells[length - 1]]
          )
            continue
          add(kind, cells, d)
          return
        }
      }
    }
  }
  switch (g.theme) {
    case 0:
      line('vacuum', 5, 2)
      for (let i = 0; i < density; i++) single('creak')
      break
    case 1:
      barrier('gate')
      for (let i = 0; i < density; i++) line('belt', 4, 2)
      single('sensor', (n) => safe(n, range + 0.5))
      break
    case 2: {
      barrier('bridge')
      const panels = [...available].filter(
        (n) =>
          f.rooms[n] &&
          !hides(g, z, n) &&
          dirs.some((d) => f.tiles[n + d] === 1),
      )
      for (const a of panels) {
        const b = panels.find(
          (n) => f.rooms[n] !== f.rooms[a] && distance(pos(a), pos(n)) >= 8,
        )
        if (b !== undefined) {
          add('passage', [a, b])
          break
        }
      }
      for (let i = 0; i < density; i++) single('armor')
      break
    }
    case 3:
      line('tunnel', 5, 3)
      for (let i = 0; i < density; i++) {
        line('wet', 3, 2)
        single('jet', (n) =>
          list.every((m) => m.kind !== 'jet' || distance(m.p, pos(n)) > 3),
        )
      }
      break
    case 4:
      for (let i = 0; i < density; i++) {
        single('chocolate')
        single('flour')
      }
      break
    case 5:
      line('train', 7, 3)
      line('spring', 6, 3)
      for (let i = 0; i < density; i++) line('car', 5, 2)
      break
  }
  return list
}
