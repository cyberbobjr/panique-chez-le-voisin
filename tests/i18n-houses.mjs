import { objects, powers } from '../frontend/domain/catalog.generated.ts'
import {
  dictionary,
  messages,
} from '../frontend/adapters/browser/catalog.generated.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Action } from '../frontend/domain/actions.ts'
import { missions } from '../frontend/domain/mischief.ts'
import {
  Profile,
  animals,
  costumes,
  awards,
  themes,
  themeChoices,
} from '../frontend/domain/profile.ts'
import {
  help,
  languages,
  setLanguage,
  t,
} from '../frontend/adapters/browser/i18n.ts'
import { playEffect } from '../frontend/adapters/browser/effects.ts'

const mechanisms = [
  'vacuum',
  'creak',
  'sleepDog',
  'gate',
  'belt',
  'sensor',
  'passage',
  'armor',
  'bridge',
  'wet',
  'jet',
  'tunnel',
  'chocolate',
  'flour',
  'car',
  'train',
  'spring',
]
const events = ['blackout', 'rain', 'dog', 'clean', 'party']
const text = (path) =>
  readFileSync(new URL('../' + path, import.meta.url), 'utf8')

test('six complete translations for menus, briefing, controls, events and achievements', () => {
  const keys = new Set([
    ...animals.map(({ name }) => name),
    ...costumes.map(({ name }) => name),
    ...themeChoices,
    ...awards.flatMap(([, title, description]) => [title, description]),
    ...help,
    ...mechanisms.map((kind) => 'mech.' + kind),
    ...events.flatMap((kind) => ['ev.' + kind, 'ev.tip.' + kind]),
    'ev.soon',
    'ev.end',
    Action.revealPassage,
    Action.crossPassage,
    Action.jump,
    'message.occupied',
    'links.external',
    'links.newTab',
    'event.upcoming',
    'mode.surprises',
    'mode.surprisesHint',
    'news.houses',
  ])
  for (const [, label] of text('index.html').matchAll(/data-aria="([^"]+)"/g))
    keys.add(label)
  const news = text('frontend/adapters/browser/updates.ts')
    .split('const highlights = [')[1]
    .split('export function')[0]
  const lines = [...news.matchAll(/'([^']{8,})'/gu)]
  assert.equal(lines.length, 4)
  for (const [, line] of lines) keys.add(line)
  for (const code of ['fr', 'en', 'pt', 'es', 'de', 'it'])
    assert.ok(languages.includes(code), code)
  const translated = new Map(Object.entries({ ...dictionary, ...messages }))
  for (const [key, row] of translated) {
    assert.equal(row.length, languages.length)
    const placeholders = (s) => s.match(/\{\d+\}/g)?.sort() ?? []
    for (const cell of row)
      assert.deepEqual(placeholders(cell), placeholders(row[0]), key)
  }
  for (const key of keys) assert.ok(translated.has(key), key)
  const expectedParameters = new Map([
    ...Object.values(objects).map((e) => ['object.' + e.id, [e.reward]]),
    ...Object.values(powers).map((e) => ['power.' + e.id, [e.seconds]]),
    ['power.clock', [15]],
    ['object.chest', [5]],
    ['object.treasure', [10]],
    ['help.distractions', [3]],
    ['help.chest', [5]],
    ['help.vents', [2]],
    ['help.powers', [15, 10]],
  ])
  for (const [i, language] of languages.entries()) {
    setLanguage(language)
    for (const [key, values] of translated) {
      const args = expectedParameters.get(key)
      const expected = args
        ? values[i].replace(/\{(\d+)\}/g, (_, n) => String(args[n]))
        : values[i]
      assert.equal(t(key), expected, key)
    }
  }
  setLanguage('fr')
})

test('catalog keys are independent of translations and saved identities', () => {
  for (const { name } of animals)
    assert.match(name, /^animal\.[a-z][a-zA-Z0-9]*$/)
  for (const { name } of costumes)
    assert.match(name, /^costume\.[a-z][a-zA-Z0-9]*$/)
  for (const key of themeChoices)
    assert.match(key, /^theme\.[a-z][a-zA-Z0-9]*$/)
  const saved = new Profile()
  for (const [id, title, description] of awards) {
    assert.equal(title, 'award.' + id)
    assert.equal(description, 'award.tip.' + id)
    assert.equal(saved.reward(id, 0), title)
  }
  const raw = JSON.stringify(saved)
  assert.deepEqual(
    JSON.parse(raw).unlocked,
    awards.map(([id]) => id),
  )
  for (const language of languages) {
    setLanguage(language)
    const restored = new Profile(raw)
    for (const [id, title] of awards) {
      assert.notEqual(t(title), title)
      assert.equal(restored.reward(id, 0), '')
    }
    assert.equal(JSON.stringify(restored), raw)
  }
  setLanguage('fr')
})

test('action IDs and saved mission indices resolve to the original labels in French', () => {
  const labels = {
    'action.hide': 'Se cacher',
    'action.leaveHiding': 'Sortir',
    'action.goUp': 'Monter',
    'action.goDown': 'Descendre',
    'action.useVent': 'Conduit',
    'action.feedDog': 'Donner la friandise',
    'action.dropPeel': '🍌 Poser',
    'action.turnOnTv': 'Allumer la TV',
    'action.setAlarm': 'Régler le réveil',
    'action.closeDoor': 'Fermer',
    'action.wearBox': 'Se déguiser',
    'action.leaveBox': 'Quitter le carton',
    'action.takeSoap': 'Prendre le savon',
    'action.takeToy': 'Prendre la peluche',
    'action.dropToy': 'Poser la peluche',
    'action.spreadSoap': 'Savonner',
    'action.takeTreasure': 'Trésor',
    'action.revealPassage': 'Révéler',
    'action.crossPassage': 'Traverser',
    'action.jump': 'Sauter',
  }
  setLanguage('fr')
  assert.deepEqual(new Set(Object.values(Action)), new Set(Object.keys(labels)))
  for (const [id, label] of Object.entries(labels)) assert.equal(t(id), label)
  assert.deepEqual(
    missions.slice(0, 4).map((id) => t(id)),
    [
      'Ramasse 10 pièces',
      'Cache-toi 2 fois',
      'Fais 3 bêtises',
      'Piège un voisin',
    ],
  )
  for (const language of languages) {
    setLanguage(language)
    for (const id of [...Object.values(Action), ...missions]) {
      assert.notEqual(t(id), id, language)
    }
    assert.equal(
      t(Action.closeDoor),
      dictionary[Action.closeDoor][languages.indexOf(language)],
    )
  }
  setLanguage('fr')
})

test('automatic selection cannot count as a seventh win and receipts survive reload', () => {
  assert(themes.length >= 6)
  assert.equal(themeChoices.length, themes.length + 1)
  const receipts = Object.fromEntries(
    Array.from({ length: 19 }, (_, n) => [n + '-4-0', n + 1]),
  )
  const profile = new Profile(
    JSON.stringify({
      theme: 6,
      visited: [4, 3, 5, 6, 3, themeChoices.length, 0, '1', null, 2.5, -1],
      receipts: {
        ...receipts,
        invalid: 999,
        '1-1-0': -1,
        '1-2-0': 0,
        '1-3-0': '1',
      },
    }),
  )
  assert.equal(profile.theme, 6)
  assert.deepEqual(profile.visited, [4, 3, 5, 0])
  assert.deepEqual(
    profile.receipts,
    Object.fromEntries(Object.entries(receipts).slice(-16)),
  )
  assert.deepEqual(new Profile(JSON.stringify(profile)), profile)
  assert.equal(
    new Profile(JSON.stringify({ theme: themeChoices.length })).theme,
    0,
  )
  assert.equal(new Set(awards.map(([id]) => id)).size, awards.length)
})

test('all house actions and events have a bounded, audible cue', () => {
  const param = {
    setValueAtTime(value) {
      assert.ok(value > 0)
    },
    exponentialRampToValueAtTime(value) {
      assert.ok(value > 0)
    },
  }
  let pulses = 0
  const ctx = {
    currentTime: 0,
    createOscillator: () => ({
      frequency: param,
      connect() {},
      start() {
        pulses++
      },
      stop(time) {
        assert.ok(time < 0.6)
      },
    }),
    createGain: () => ({ gain: param, connect() {} }),
  }
  for (const name of [
    ...mechanisms.filter((m) => m !== 'sleepDog'),
    'wake',
    'land',
    'warning',
    'event',
    'pop',
    'endEvent',
    'bonus',
  ]) {
    pulses = 0
    playEffect(ctx, name)
    assert.ok(pulses >= 1 && pulses <= 4, name)
  }
})

test('static game, accessibility, lobby and administration labels all reference known keys', async () => {
  const { messages: dashboard } =
    await import('../dashboard/messages.generated.ts')
  for (const file of [
    'index.html',
    'dashboard/index.html',
    'admin/index.html',
  ]) {
    const source = text(file)
    const known =
      file === 'index.html'
        ? { ...dictionary, ...messages }
        : { ...dictionary, ...messages, ...dashboard }
    const markers = [...source.matchAll(/data-(?:i18n|aria|duo|t)="([^"]*)"/g)]
    assert.ok(markers.length > 0, file)
    for (const [, key] of markers)
      assert.ok(Object.hasOwn(known, key), file + ' ' + key)
    assert.doesNotMatch(source, /data-(?:i18n|duo|t)="[^"]+">\s*[^<\s]/)
  }
})
