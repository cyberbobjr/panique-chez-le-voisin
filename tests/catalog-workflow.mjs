import test from 'node:test'
import assert from 'node:assert/strict'
import {
  cpSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { generate } from '../scripts/catalogs.mjs'
import { Game } from '../shared/domain/game.ts'
import { encode } from '../frontend/application/snapshot.ts'
import { configs } from '../scripts/setup.mjs'

const outputs = [
  'dashboard/messages.generated.ts',
  'shared/domain/catalog.generated.ts',
  'frontend/adapters/browser/catalog.generated.ts',
]
function sandbox(t) {
  const root = mkdtempSync(join(tmpdir(), 'raton-catalog-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  for (const path of [
    'content',
    'frontend',
    'shared',
    'server',
    'duo',
    'functions',
    'admin',
    'dashboard',
    'scripts',
    'tests/fixtures',
    'tests/catalog-baseline.mjs',
    'tsconfig.json',
    'package.json',
    'vite.config.mjs',
    'build.mjs',
    'index.html',
  ])
    cpSync(path, join(root, path), {
      recursive: true,
      filter: (file) => !file.endsWith('.generated.ts'),
    })
  for (const name of configs)
    cpSync(name + '.example.json', join(root, name + '.json'))
  for (const name of ['assets', 'public', 'node_modules', 'accueil.png'])
    symlinkSync(resolve(name), join(root, name))
  return root
}
const cases = [
  ['neighbors', 'sleeper', 'dozer', {}],
  ['houses', 'aquarium', 'lagoon', {}],
  [
    'power-ups',
    'magnet',
    'pull',
    { token: 'test-pull', seconds: 7, eligible: ['robots'] },
  ],
  ['traps', 'soap', 'foam', { repair: false, lifetime: 4 }],
]
function variant(root, entry, source) {
  const folder = join(root, 'content/i18n')
  const dictionaries = readdirSync(folder)
    .filter((f) => f.endsWith('.json'))
    .map((f) => [
      f.slice(0, -5),
      JSON.parse(readFileSync(join(folder, f), 'utf8')).catalog,
    ])
  entry.translations = {}
  for (const [field, key] of Object.entries(entry.text)) {
    const ref = key.startsWith('action.')
      ? key + '.' + entry.id
      : key.replace(new RegExp('\\.' + source + '$'), '.' + entry.id)
    entry.text[field] = ref
    entry.translations[ref] = Object.fromEntries(
      dictionaries.map(([lang, rows]) => [lang, rows[key] + ' ' + entry.id]),
    )
  }
}

function write(root, group, entry) {
  const file = 'content/' + group + '/' + entry.id + '.ts'
  writeFileSync(
    join(root, file),
    "import type {Entry} from '../schema.ts'\nexport default " +
      JSON.stringify(entry) +
      " as const satisfies Entry<'" +
      group +
      "'>\n",
  )
  return file
}

test('independent one-file additions and removal through the actual build', async (t) => {
  const root = sandbox(t)
  const run = (command, args, env = {}) => {
    const environment = { ...process.env, ...env }
    delete environment.NODE_TEST_CONTEXT
    try {
      execFileSync(command, args, {
        cwd: root,
        env: environment,
        stdio: 'pipe',
      })
    } catch (e) {
      throw Error(String(e.stdout) + String(e.stderr))
    }
  }
  const full = process.env.CATALOG_BROWSER === '1'
  const oldSave = encode(new Game({
    difficulty: 0,
    seed: 31,
    round: 1,
    bank: 0,
    previous: [],
    theme: 1,
  }))
  const build = () =>
    full
      ? run('npm', ['run', 'build'])
      : run(process.execPath, ['scripts/dashboard.mjs'])
  await t.test(
    'one locale file extends the game, catalogs, language picker and dashboard',
    async () => {
      const file = join(root, 'content/i18n/zz.json')
      const locale = JSON.parse(
        readFileSync(join(root, 'content/i18n/fr.json'), 'utf8'),
      )
      locale.order = 999
      locale.name = 'Test language'
      locale.catalog['neighbor.athlete'] = 'Test athlete'
      locale.catalog['mission.trap'] = 'Test mission'
      locale.game['button.play'] = 'Test play'
      locale.dashboard['admin.title'] = 'Test dashboard'
      try {
        writeFileSync(file, JSON.stringify(locale))
        build()
        assert.equal(
          readFileSync(join(root, outputs[1]), 'utf8'),
          readFileSync(outputs[1], 'utf8'),
        )
        run(process.execPath, ['tests/fixtures/catalog-case.mjs'], {
          CASE: 'language',
          OLD_SAVE: oldSave,
        })
        for (const [section, key, value] of [
          ['catalog', 'mission.trap', undefined],
          ['catalog', 'neighbor.athlete', ' '],
          ['game', 'house.completed', 'Missing parameter'],
          ['dashboard', 'admin.title', undefined],
          ['game', 'extra.unknown', 'Extra'],
        ]) {
          const invalid = structuredClone(locale)
          invalid[section][key] = value
          writeFileSync(file, JSON.stringify(invalid))
          await assert.rejects(
            generate(root),
            (e) => e.message.includes('zz.json') && e.message.includes(key),
          )
        }
      } finally {
        rmSync(file, { force: true })
      }
    },
  )
  for (const [group, original, id, overrides] of cases) {
    await t.test('content/' + group + '/' + id + '.ts', async () => {
      const entry = structuredClone(
        (await import('../content/' + group + '/' + original + '.ts')).default,
      )
      const slot = readdirSync(join(root, 'content', group)).filter((f) =>
        f.endsWith('.ts'),
      ).length
      Object.assign(entry, { id, slot })
      if (group === 'houses')
        Object.assign(entry.game, { choice: slot + 1, cycle: slot })
      Object.assign(entry.game, overrides)
      variant(root, entry, original)
      if (id === 'pull') entry.art.icon = '🌀'
      const file = write(root, group, entry)
      try {
        build()
        run(process.execPath, ['tests/fixtures/catalog-case.mjs'], {
          CASE: id,
          OLD_SAVE: oldSave,
          SLOT: String(slot),
        })
        if (id === 'dozer') {
          const before = readFileSync(join(root, outputs[1]), 'utf8')
          entry.translations[entry.text.name].fr = 'Changed'
          write(root, group, entry)
          await generate(root)
          assert.equal(readFileSync(join(root, outputs[1]), 'utf8'), before)
          assert.match(readFileSync(join(root, outputs[2]), 'utf8'), /Changed/)
        }
      } finally {
        rmSync(join(root, file))
      }
    })
  }
  await t.test('typed variants in every remaining family', async () => {
    const paths = []
    try {
      for (const [group, source, id] of [
        ['animals', 'mouse', 'vole'],
        ['costumes', 'ninja', 'scout'],
        ['missions', 'trap', 'prank'],
        ['awards', 'worksite', 'helper'],
        ['mechanisms', 'jet', 'spray'],
        ['events', 'party', 'festival'],
        ['mischief', 'toy', 'doll'],
        ['objects', 'chest', 'safe'],
      ]) {
        const entry = structuredClone(
          (await import('../content/' + group + '/' + source + '.ts')).default,
        )
        entry.id = id
        entry.slot = readdirSync(join(root, 'content', group)).filter((f) =>
          f.endsWith('.ts'),
        ).length
        if (group === 'mechanisms') entry.game.eligible = ['aquarium']
        variant(root, entry, source)
        paths.push(write(root, group, entry))
      }
      build()
      run(process.execPath, [
        '--input-type=module',
        '-e',
        `
      import assert from 'node:assert/strict'
      import * as c from './shared/domain/catalog.generated.ts'
      import {Game} from './shared/domain/game.ts'
      import {decode,encode} from './frontend/application/snapshot.ts'
      import {presets} from './shared/domain/settings.ts'
      import {eventKinds} from './shared/domain/events.ts'
      import {animals,costumes,awards} from './shared/domain/profile.ts'
      import {missions} from './shared/domain/mischief.ts'
      const gameFor=matches=>{
        for(let seed=1;seed<100;seed++) {
          const g=new Game({
            difficulty: 4,
            seed,
            round: 1,
            bank: 0,
            previous: [],
            theme: 3,
          })
          if(matches(g))return g
        }
        assert.fail('variant never appeared')
      }
      const g=gameFor(g=>g.items.toy.id==='doll')
      assert.equal(g.items.toy.id,'doll')
      assert(gameFor(g=>g.items.chest.id==='safe'))
      const jets=gameFor(g=>g.mechanisms[0].some(m=>m.kind==='spray'))
      assert(decode(encode(jets)).mechanisms[0].some(m=>m.kind==='spray'))
      assert(presets[3].events[eventKinds.indexOf('festival')])
      assert(awards.some(([id])=>id==='helper'))
      assert(missions.includes('mission.prank'))
      assert.equal(animals[c.species.vole.slot].name,'animal.vole')
      assert.equal(costumes[c.outfits.scout.slot].name,'costume.scout')
    `,
      ])
    } finally {
      for (const file of paths) rmSync(join(root, file))
    }
  })
  build()
  for (const path of outputs)
    assert.equal(
      readFileSync(join(root, path), 'utf8'),
      readFileSync(path, 'utf8'),
    )
  run(process.execPath, ['--test', 'tests/catalog-baseline.mjs'])
})

test('authoring errors identify the file and field', async (t) => {
  const root = sandbox(t)
  const original = (await import('../content/power-ups/magnet.ts')).default
  for (const [change, field] of [
    [(e) => (e.id = 'speed'), 'id'],
    [(e) => (e.slot = 0), 'slot'],
    [(e) => (e.game.eligible = ['absent']), 'eligible'],
    [(e) => (e.game.seconds = -1), 'seconds'],
    [(e) => (e.text.name = 'power.unknown'), 'text.name'],
    [(e) => (e.game.effect.timer = 'unknown'), 'unknown'],
  ]) {
    const entry = structuredClone(original)
    change(entry)
    const file = join(root, 'content/power-ups/magnet.ts')
    writeFileSync(
      file,
      "import type {Entry} from '../schema.ts'\nexport default " +
        JSON.stringify(entry) +
        " as const satisfies Entry<'power-ups'>",
    )
    await assert.rejects(
      generate(root),
      (e) => e.message.includes('magnet.ts') && e.message.includes(field),
    )
  }
})
