import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'
import { readLocales, translatedRows } from './locales.mjs'

const families = {
  neighbors: 'residents',
  houses: 'houses',
  'power-ups': 'powers',
  traps: 'traps',
  mischief: 'props',
  objects: 'objects',
  mechanisms: 'devices',
  events: 'events',
  animals: 'species',
  costumes: 'outfits',
  awards: 'badges',
  missions: 'missions',
}
const keys = {
  neighbors: 'neighbor',
  houses: 'theme',
  'power-ups': 'power',
  traps: 'trap',
  mischief: 'prop',
  objects: 'object',
  mechanisms: 'mech',
  events: 'ev',
  animals: 'animal',
  costumes: 'costume',
  awards: 'award',
  missions: 'mission',
}
function label(group, id, field) {
  if (group === 'neighbors' && field === 'sleepDog') return 'mech.sleepDog'
  const prefix = keys[group]
  if (field === 'name' || (group === 'mechanisms' && field === 'tip'))
    return prefix + '.' + id
  if (field === 'tip' || field === 'trait' || field === 'locked')
    return prefix + '.' + field + '.' + id
  return 'action.' + field
}
function registerLabels(group, entry, refs, local, locales) {
  for (const [field, key] of Object.entries(entry.text)) {
    const expected = label(group, entry.id, field)
    const canonical =
      expected.startsWith('action.') && refs.has(expected)
        ? expected + '.' + entry.id
        : expected
    if (key !== canonical)
      fail(entry, 'text.' + field + ' expected ' + canonical)
    if (refs.has(key)) fail(entry, 'text.' + field + ' duplicate ' + key)
    refs.add(key)
  }
  for (const [key, row] of Object.entries(entry.translations ?? {})) {
    if (
      !Object.values(entry.text).includes(key) ||
      Object.keys(row).some((code) => !locales.some((l) => l.code === code))
    )
      fail(entry, 'translations.' + key)
    local.set(key, row)
  }
}

function fail(entry, field) {
  throw Error(entry.path + ' · ' + field)
}
function unique(list, get, field) {
  const seen = new Map()
  for (const e of list) {
    const value = get(e)
    if (seen.has(value))
      fail(
        e,
        'duplicate ' + field + ' ' + value + ' also in ' + seen.get(value),
      )
    seen.set(value, e.path)
  }
}
function number(e, value, field, min, max, integer = true) {
  if (
    !Number.isFinite(value) ||
    value < min ||
    value > max ||
    (integer && !Number.isInteger(value))
  )
    fail(e, 'invalid ' + field)
}
function validate(group, list) {
  unique(list, (e) => e.id, 'id')
  unique(list, (e) => e.slot, 'slot')
  for (const [i, e] of list.entries()) {
    const g = e.game
    if (
      !/^[a-z][a-zA-Z0-9]*$/.test(e.id) ||
      Object.hasOwn(Object.prototype, e.id)
    )
      fail(e, 'invalid id')
    if (e.slot !== i) fail(e, 'expected slot ' + i)
    if (!Object.keys(e.text).length) fail(e, 'missing text')
    for (const field of ['pickup', 'use', 'release'])
      if (g[field] && !e.text[g[field]]) fail(e, 'text.' + g[field])
    if (e.art.icon && /[<>]/.test(e.art.icon)) fail(e, 'art.icon')
    for (const [field, v] of Object.entries(g)) {
      if (typeof v === 'number')
        number(
          e,
          v,
          field,
          [
            'reward',
            'price',
            'choice',
            'weight',
            'cycle',
            'firstTier',
          ].includes(field) || g.effect === 'box'
            ? 0
            : 0.001,
          9999,
          ![
            'seconds',
            'lifetime',
            'speed',
            'jump',
            'boost',
            'sticky',
            'gap',
            'immunity',
            'clearance',
            'fall',
            'visible',
            'pulse',
            'bump',
            'duration',
          ].includes(field),
        )
    }
    if (g.eligible && new Set(g.eligible).size !== g.eligible.length)
      fail(e, 'eligible')
    if (g.phases) {
      if (new Set(g.phases).size !== g.phases.length) fail(e, 'phases')
      const strategy = g.behavior ?? g.effect
      const base = list.find(
        (other) => (other.game.behavior ?? other.game.effect) === strategy,
      )
      if (
        !base.game.phases.every((phase) => g.phases.includes(phase)) ||
        base.game.phases.length !== g.phases.length
      )
        fail(e, 'phases')
    }
    if (group === 'neighbors') {
      for (const [k, v] of Object.entries(g.weights))
        number(e, v, 'weights.' + k, 0, 100)
      for (const [k, [v, min, max]] of Object.entries(g.timing)) {
        number(e, v, 'timing.' + k, min, max, false)
        if (min <= 0 || max > 15 || !Number.isInteger(v * 10))
          fail(e, 'timing.' + k)
      }
      for (const [k, v] of Object.entries(g.tuning))
        number(e, v, 'tuning.' + k, 0.01, 15, false)
      if ((g.role === 'tracker') !== (g.behavior === 'dog')) fail(e, 'role')
    }
    if (
      (g.source === 'soap' || ['alarm', 'toy', 'box'].includes(g.effect)) &&
      !e.art.sprite
    )
      fail(e, 'art.sprite')
    if (group === 'houses' && e.id === 'auto') fail(e, 'reserved id')
    if (group === 'awards' && e.id === 'daily') fail(e, 'reserved id')
    if (group === 'costumes')
      number(e, e.art.duration, 'art.duration', 1, 60000)
    if (group === 'traps' && g.source !== 'soap' && !e.text.name)
      fail(e, 'text.name')
    if (group === 'objects') {
      if (g.effect !== 'stairs' && !e.text.name) fail(e, 'text.name')
      if (g.effect === 'chest' && !e.text.locked) fail(e, 'text.locked')
      if (g.effect === 'coin') number(e, g.count, 'count', 1, 100)
    }
    if (group === 'events') {
      number(e, g.firstTier, 'firstTier', 1, 3)
      number(e, g.maxOwners, 'maxOwners', 1, 8)
      if (g.duration !== 'duration')
        number(e, g.duration, 'duration', 1, 25, false)
      if (g.reward !== ['rain', 'party'].includes(g.effect)) fail(e, 'reward')
    }
    if (group === 'houses') {
      number(e, g.weight, 'weight', 0, 100)
      if (g.choice !== (i >= 6 ? i + 1 : i)) fail(e, 'choice (6 is automatic)')
      if (
        !g.powers.length ||
        !g.recipe.length ||
        g.recipe.some((step) => !step.length)
      )
        fail(e, 'powers/recipe')
      if (
        (e.art.style === 'wood' || e.art.style === 'stone') &&
        e.art.planks.length !== 4
      )
        fail(e, 'art.planks')
      if (
        ![e.art.wall, e.art.paint, e.art.color, ...e.art.planks].every((s) =>
          /^#[a-f0-9]{6}$/i.test(s),
        )
      )
        fail(e, 'art.palette')
    }
    if (group === 'power-ups') {
      if (!g.token.trim() || g.token === 'coin') fail(e, 'token')
      for (const [field, value] of Object.entries(g.effect))
        if (typeof value === 'number')
          number(
            e,
            value,
            'effect.' + field,
            field === 'hearing' ? 0 : 0.01,
            100,
            false,
          )
    }
    if (group === 'mechanisms') {
      const [max, min] = g.length
      number(e, min, 'length.min', 1, 8)
      number(e, max, 'length.max', min, 8)
      if (g.placement === 'line' && min < 2) fail(e, 'length.min')
      if (g.cycle) {
        const { active, warning, recovery } = g.cycle
        if ((active === 'barrier') !== (g.placement === 'barrier'))
          fail(e, 'cycle.active')
        if (
          warning <= 0 ||
          recovery <= 0 ||
          active <= 0 ||
          warning + recovery + (active === 'barrier' ? 1.28 : active) >= 4
        )
          fail(e, 'cycle')
      }
    }
  }
}

function resolvePools(data) {
  const { houses, powers, devices, residents } = data
  unique(houses, (e) => e.game.choice, 'choice')
  unique(houses, (e) => e.game.cycle, 'cycle')
  unique(powers, (e) => e.game.token, 'token')
  if (residents.filter((e) => e.game.role === 'tracker').length !== 1)
    fail(residents[0], 'tracker count')
  for (const mode of ['easy', 'normal', 'hard', 'challenge']) {
    if (
      !residents.some(
        ({ game: g }) =>
          g.role === 'owner' &&
          g.weights[mode] > 0 &&
          (mode !== 'challenge' || g.from === 1),
      )
    )
      fail(residents[0], 'weights.' + mode)
  }
  if (!houses.some((e) => e.game.weight)) fail(houses[0], 'no positive weight')
  for (const h of houses) {
    h.game.variants = {}

    const refs = h.game.recipe.flat()
    if (refs.some((id) => !devices.some((d) => d.id === id)))
      fail(h, 'recipe reference')
    for (const id of refs) {
      const current = devices.find((d) => d.id === id)
      const choices = devices.filter(
        (d) =>
          d.id !== id &&
          d.game.effect === current.game.effect &&
          d.game.eligible.includes(h.id),
      )
      if (choices.length) h.game.variants[id] = choices.map((d) => d.id)
    }
    const pool = h.game.powers
    if (
      pool.some((id) => !powers.some((p) => p.id === id)) ||
      new Set(pool).size !== pool.length
    )
      fail(h, 'powers reference')
  }
  for (const d of devices)
    for (const id of d.game.eligible) {
      const h = houses.find((h) => h.id === id)
      if (
        !h ||
        !h.game.recipe
          .flat()
          .some(
            (key) =>
              devices.find((x) => x.id === key).game.effect === d.game.effect,
          )
      )
        fail(d, 'eligible reference ' + id)
    }
  for (const p of powers)
    for (const id of p.game.eligible) {
      const h = houses.find((h) => h.id === id)
      if (!h) fail(p, 'eligible reference ' + id)
      if (!h.game.powers.includes(p.id)) h.game.powers.push(p.id)
    }
}
const header = '// Generated by scripts/catalogs.mjs. Edit content/ instead.\n'
function record(name, entries) {
  return (
    'export const ' +
    name +
    ' = {\n' +
    entries
      .map(
        ([key, value]) =>
          '  ' + JSON.stringify(key) + ': ' + JSON.stringify(value) + ',\n',
      )
      .join('') +
    '} as const\n'
  )
}
function output(path, value) {
  if (!existsSync(path) || readFileSync(path, 'utf8') !== value)
    writeFileSync(path, value)
}
// Read literal nodes from the type-checked source. Never execute content modules
// or retain a previous version in Node's module cache during development.
function literal(node, path) {
  if (ts.isStringLiteral(node)) return node.text
  if (ts.isNumericLiteral(node)) return Number(node.text)
  if (
    ts.isPrefixUnaryExpression(node) &&
    node.operator === ts.SyntaxKind.MinusToken &&
    ts.isNumericLiteral(node.operand)
  )
    return -Number(node.operand.text)
  if (node.kind === ts.SyntaxKind.TrueKeyword) return true
  if (node.kind === ts.SyntaxKind.FalseKeyword) return false
  if (ts.isArrayLiteralExpression(node))
    return node.elements.map((n, i) => literal(n, path + '[' + i + ']'))
  if (ts.isObjectLiteralExpression(node))
    return Object.fromEntries(
      node.properties.map((p) => {
        if (
          !ts.isPropertyAssignment(p) ||
          !(ts.isIdentifier(p.name) || ts.isStringLiteral(p.name))
        )
          throw Error(path + ' · expected literal field')
        return [p.name.text, literal(p.initializer, path + '.' + p.name.text)]
      }),
    )
  throw Error(path + ' · expected literal data')
}
function definition(source, group, path) {
  const statement = source.statements.find(ts.isExportAssignment)
  const expr = statement?.expression
  if (
    !expr ||
    !ts.isSatisfiesExpression(expr) ||
    expr.type.typeArguments?.[0]?.literal?.text !== group ||
    !ts.isAsExpression(expr.expression)
  )
    throw Error(
      path + ' · expected default export as const satisfies Entry for ' + group,
    )
  return { ...literal(expr.expression.expression, path), path }
}
export async function generate(root = process.cwd()) {
  const data = {},
    files = []
  for (const [group, name] of Object.entries(families)) {
    const dir = join(root, 'content', group)
    const list = (data[name] = [])
    for (const file of readdirSync(dir)
      .filter((f) => f.endsWith('.ts'))
      .sort()) {
      const path = join(dir, file)
      files.push(path)
      list.push(path)
    }
    if (!list.length) throw Error(group + ' is empty')
  }
  const program = ts.createProgram(files, {
    strict: true,
    noEmit: true,
    types: [],
    skipLibCheck: true,
    target: ts.ScriptTarget.ESNext,
    allowImportingTsExtensions: true,
    module: ts.ModuleKind.NodeNext,
  })
  const errors = ts.getPreEmitDiagnostics(program)
  if (errors.length)
    throw Error(
      ts.formatDiagnostics(errors, {
        getCanonicalFileName: (s) => s,
        getCurrentDirectory: () => root,
        getNewLine: () => '\n',
      }),
    )
  for (const [group, name] of Object.entries(families)) {
    data[name] = data[name]
      .map((path) =>
        definition(program.getSourceFile(path), group, relative(root, path)),
      )
      .sort((a, b) => a.slot - b.slot)
    validate(group, data[name])
  }
  resolvePools(data)
  let domain = header,
    adapter = header
  const locales = readLocales(root)
  const refs = new Set(),
    local = new Map()
  for (const [group, name] of Object.entries(families)) {
    const list = data[name]
    domain += record(
      name,
      list.map(({ id, slot, game }) => [id, { id, slot, ...game }]),
    )
    for (const entry of list) registerLabels(group, entry, refs, local, locales)
    adapter += record(
      name,
      list.map(({ id, art, text }) => [id, { ...art, ...text }]),
    )
  }
  const copy = translatedRows(locales, 'catalog', refs, local)
  const ui = translatedRows(locales, 'game', Object.keys(locales[0].game))
  const admin = translatedRows(
    locales,
    'dashboard',
    Object.keys(locales[0].dashboard),
  )
  for (const [key] of [...ui, ...admin]) {
    if (refs.has(key)) throw Error(locales[0].path + ' · duplicate key ' + key)
    refs.add(key)
  }
  adapter += record('dictionary', copy)
  adapter += record(
    'languageNames',
    locales.map((locale) => [locale.code, locale.name]),
  )
  adapter += record('messages', ui)
  output(
    join(root, 'dashboard/messages.generated.ts'),
    header + record('messages', admin),
  )
  output(join(root, 'frontend/domain/catalog.generated.ts'), domain)
  output(join(root, 'frontend/adapters/browser/catalog.generated.ts'), adapter)
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await generate()
