import { devices } from './catalog.generated.ts'
import { house } from './houses.ts'
import { W, cell, distance, paths, pos, start } from './grid.ts'
import type { Game } from './game.ts'
import { settings } from './settings.ts'

export type Device = keyof typeof devices
export type Mechanism = {
  kind: Device
  n: number
  cells: number[]
  p: Game['p']
  angle: number
  phase: (typeof devices)[Device]['phases'][number]
  t: number
  pulse: number
  temporary?: boolean
  trips?: number
}

function device(kind: Device, cells: number[], direction = 1): Mechanism {
  const n =
    devices[kind].effect === 'train'
      ? cells[Math.floor(cells.length / 2)]
      : cells[0]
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
  const barrier = (kind: Device) => {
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
      if (devices[kind].effect === 'train' && length % 2 === 0) continue
      for (const n of available) {
        for (const d of dirs) {
          const cells = lane(available, n, d, length)
          if (!cells) continue
          if (
            (devices[kind].effect === 'vacuum' ||
              devices[kind].effect === 'car') &&
            cells.some((v) => hides(g, z, v))
          )
            continue
          if (
            devices[kind].effect === 'spring' &&
            cells.some((v) => !f.rooms[v] || hides(g, z, v))
          )
            continue
          if (devices[kind].effect === 'train') {
            const mid = cells[(length - 1) / 2],
              side = Math.abs(d) === W ? 1 : W
            if (f.tiles[mid - side] || f.tiles[mid + side] || !detour([mid]))
              continue
          }
          if (
            devices[kind].effect === 'tunnel' &&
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
  const recipe = house(g.theme)
  const variants: Partial<Record<Device, readonly Device[]>> = recipe.variants
  function place(id: Device) {
    const choices = variants[id]?.filter(
      (key) => devices[key].slot < g.layout.devices,
    )
    const kind = choices?.length
      ? [id, ...choices][(g.seed >>> 0) % (1 + choices.length)]
      : id

    const spec = devices[kind]
    switch (spec.placement) {
      case 'line':
        return line(kind, spec.length[0], spec.length[1])
      case 'barrier':
        return barrier(kind)
      case 'single':
        return single(kind)
      case 'sensor':
        return single(kind, (n) => safe(n, range + spec.clearance))
      case 'jet':
        return single(kind, (n) =>
          list.every(
            (m) =>
              devices[m.kind].effect !== 'jet' ||
              distance(m.p, pos(n)) > spec.gap,
          ),
        )
      case 'passage': {
        const panels = [...available].filter(
          (n) =>
            f.rooms[n] &&
            !hides(g, z, n) &&
            dirs.some((d) => f.tiles[n + d] === 1),
        )
        for (const a of panels) {
          const b = panels.find(
            (n) =>
              f.rooms[n] !== f.rooms[a] && distance(pos(a), pos(n)) >= spec.gap,
          )
          if (b !== undefined) {
            add(kind, [a, b])
            break
          }
        }
      }
    }
  }
  for (const step of recipe.recipe) {
    if (typeof step === 'string') place(step)
    else for (let i = 0; i < density; i++) for (const kind of step) place(kind)
  }
  return list
}
