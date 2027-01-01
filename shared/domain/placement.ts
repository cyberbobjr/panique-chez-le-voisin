import { devices } from './catalog.generated.ts'
import { traitsOf } from './device-traits.ts'
import type { Device, Mechanism } from './mechanism.ts'
import { house } from './houses.ts'
import {
  W,
  cell,
  distance,
  isHidingTile,
  paths,
  pos,
  start,
} from './grid.ts'
import type { Scene } from './house-state.ts'
import { randomStream } from './random.ts'
import { settings } from './settings.ts'
import { Tile } from './tiles.ts'

function facing(direction: number) {
  if (direction === W) return Math.PI / 2
  if (direction === -W) return -Math.PI / 2
  return direction === -1 ? Math.PI : 0
}

function device(kind: Device, cells: number[], direction = 1): Mechanism {
  const n = traitsOf(kind).middleAnchor
    ? cells[Math.floor(cells.length / 2)]
    : cells[0]
  const angle = facing(direction)
  return { kind, n, cells, p: pos(n), angle, phase: 'idle', t: 0, pulse: 0 }
}

// Candidate order depends only on the house and floor. Rejecting a layout
// never consumes a draw from the furniture, residents or event streams.
function candidates(g: Scene, z: number) {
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
  const random = randomStream(g.seed ^ Math.imul(0x9e3779b9, z + 41))
  for (let i = free.length - 1; i > 0; i--) {
    const j = random(i + 1)
    ;[free[i], free[j]] = [free[j], free[i]]
  }
  return { free, safe }
}

function hides(g: Scene, z: number, n: number) {
  return [1, -1, W, -W].some((d) => isHidingTile(g.floors[z].tiles[n + d]))
}

function lane(available: Set<number>, n: number, d: number, length: number) {
  const cells = [n]
  for (let k = 1; k < length; k++) {
    if (!available.has(n + k * d)) return
    cells.push(n + k * d)
  }
  return cells
}

export function addVacuum(g: Scene, z: number, n: number) {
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

// State shared by the placement steps of one floor. `available` and `list`
// change as devices are added; `plan` keeps each barrier closed.
type Site = {
  g: Scene
  z: number
  list: Mechanism[]
  plan: number[]
  available: Set<number>
  safe: (n: number, radius: number) => boolean
  range: number
}

const dirs = [1, W, -1, -W]

function addDevice(site: Site, kind: Device, cells: number[], d = 1) {
  for (const n of cells) site.available.delete(n)
  site.list.push(device(kind, cells, d))
}

function singlePiece(site: Site, kind: Device, accept = (_n: number) => true) {
  const f = site.g.floors[site.z]
  for (const n of site.available) {
    if (!f.rooms[n] || !accept(n)) continue
    for (const d of dirs) {
      if (f.tiles[n + d] || f.tiles[n - d]) continue
      addDevice(site, kind, [n], d)
      return
    }
  }
}

// Stronger than checking just the coins: when all barriers are closed,
// every other floor cell must remain reachable without a special action.
function keepsRoutes(site: Site, cells: number[]) {
  const { plan } = site
  for (const n of cells) plan[n] = Tile.wall
  const route = paths(plan, start)
  if (plan.every((v, n) => v || route[n] >= 0)) return true
  for (const n of cells) plan[n] = Tile.empty
  return false
}

function barrierPiece(site: Site, kind: Device) {
  const f = site.g.floors[site.z]
  for (const n of site.available) {
    if (f.rooms[n]) continue
    for (const d of [1, W]) {
      if (
        !site.available.has(n + d) ||
        f.rooms[n + d] ||
        !keepsRoutes(site, [n, n + d])
      )
        continue
      addDevice(site, kind, [n, n + d], d)
      return
    }
  }
}

// A line fits when its cells pass the rules of its device effect.
function lineFits(
  site: Site,
  kind: Device,
  cells: number[],
  length: number,
  d: number,
) {
  const f = site.g.floors[site.z]
  const rule = traitsOf(kind)
  if (rule.avoidsHiding && cells.some((v) => hides(site.g, site.z, v)))
    return false
  if (rule.rooms && cells.some((v) => !f.rooms[v])) return false
  if (rule.sidesClear) {
    const mid = cells[(length - 1) / 2],
      side = Math.abs(d) === W ? 1 : W
    if (f.tiles[mid - side] || f.tiles[mid + side] || !keepsRoutes(site, [mid]))
      return false
  }
  if (
    rule.endsInOtherRoom !== undefined &&
    length > rule.endsInOtherRoom &&
    f.rooms[cells[0]] === f.rooms[cells[length - 1]]
  )
    return false
  return true
}

function linePiece(
  site: Site,
  kind: Device,
  longest: number,
  shortest: number,
) {
  for (let length = longest; length >= shortest; length--) {
    if (traitsOf(kind).oddLength && length % 2 === 0) continue
    for (const n of site.available) {
      for (const d of dirs) {
        const cells = lane(site.available, n, d, length)
        if (!cells || !lineFits(site, kind, cells, length, d)) continue
        addDevice(site, kind, cells, d)
        return
      }
    }
  }
}

// A passage needs two panels in different rooms, at least `gap` apart.
function passagePiece(site: Site, kind: Device, gap: number) {
  const f = site.g.floors[site.z]
  const panels = [...site.available].filter(
    (n) =>
      f.rooms[n] &&
      !hides(site.g, site.z, n) &&
      dirs.some((d) => f.tiles[n + d] === Tile.wall),
  )
  for (const a of panels) {
    const b = panels.find(
      (n) => f.rooms[n] !== f.rooms[a] && distance(pos(a), pos(n)) >= gap,
    )
    if (b !== undefined) {
      addDevice(site, kind, [a, b])
      break
    }
  }
}

function placeDevice(
  site: Site,
  id: Device,
  variants: Partial<Record<Device, readonly Device[]>>,
) {
  const choices = variants[id]?.filter(
    (key) => devices[key].slot < site.g.layout.devices,
  )
  const kind = choices?.length
    ? [id, ...choices][(site.g.seed >>> 0) % (1 + choices.length)]
    : id

  const spec = devices[kind]
  switch (spec.placement) {
    case 'line':
      return linePiece(site, kind, spec.length[0], spec.length[1])
    case 'barrier':
      return barrierPiece(site, kind)
    case 'single':
      return singlePiece(site, kind)
    case 'sensor':
      return singlePiece(site, kind, (n) =>
        site.safe(n, site.range + spec.clearance),
      )
    case 'jet':
      return singlePiece(site, kind, (n) =>
        site.list.every(
          (m) =>
            devices[m.kind].effect !== spec.effect ||
            distance(m.p, pos(n)) > spec.gap,
        ),
      )
    case 'passage':
      return passagePiece(site, kind, spec.gap)
  }
}

export function install(g: Scene, z: number) {
  const list: Mechanism[] = []
  if (g.generator === 1) return list
  const f = g.floors[z]
  const { free, safe } = candidates(g, z)
  const { range, density } = settings(g)
  const site: Site = {
    g,
    z,
    list,
    plan: f.tiles.slice(),
    available: new Set(free),
    safe,
    range,
  }
  const recipe = house(g.theme)
  for (const step of recipe.recipe) {
    if (typeof step === 'string') placeDevice(site, step, recipe.variants)
    else
      for (let i = 0; i < density; i++)
        for (const kind of step) placeDevice(site, kind, recipe.variants)
  }
  return list
}
