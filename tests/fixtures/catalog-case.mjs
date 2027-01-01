import {
  setLanguage,
  t as translate,
} from '../../frontend/adapters/browser/i18n.ts'
import {
  residents,
  missions,
} from '../../frontend/adapters/browser/catalog.generated.ts'
import { devices } from '../../shared/domain/catalog.generated.ts'
// Runs in a fresh Node process inside each disposable checkout.
import test from 'node:test'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { Game, pos, start } from '../../shared/domain/game.ts'
import { Duo } from '../../shared/domain/duo.ts'
import { defaults, validRules } from '../../shared/domain/rules.ts'
import { rest } from '../../shared/domain/behavior.ts'
import { alert } from '../../shared/domain/hearing.ts'
import { behavior } from '../../shared/domain/neighborhood.ts'
import { standard, kinds } from '../../shared/domain/neighbors.ts'
import { presets, chooseTheme } from '../../shared/domain/settings.ts'
import { Profile } from '../../shared/domain/profile.ts'
import { advanceProps } from '../../shared/domain/mischief.ts'
import { repairable } from '../../shared/domain/interactions.ts'
import { timerBars } from '../../frontend/adapters/browser/power-icons.ts'
import { actionLabel } from '../../frontend/adapters/browser/interaction-labels.ts'
import { decode, encode } from '../../frontend/application/snapshot.ts'
import { roomFixture } from './room.mjs'

let game
const id = process.env.CASE
const slot = Number(process.env.SLOT)
const choice = slot + 1
function findGame(theme, matches) {
  for (let seed = 1; seed <= 100; seed++) {
    const candidate = new Game({
      difficulty: 0,
      seed,
      round: 1,
      bank: 0,
      rules: defaults,
      previous: [],
      theme,
    })
    if (matches(candidate)) return candidate
  }
  assert.fail('variant never appeared')
}
test(id, async (t) => {
  const old = decode(process.env.OLD_SAVE)
  assert.deepEqual(
    [...old.floor.items],
    JSON.parse(process.env.OLD_SAVE).game.floors[0].items,
  )
  assert.equal(encode(old), process.env.OLD_SAVE)
  if (id === 'language') {
    assert.equal(setLanguage('ZZ-test'), 'zz')
    assert.equal(translate(residents.athlete.name), 'Test athlete')
    assert.equal(translate(missions.trap.name), 'Test mission')
    assert.equal(translate('button.play'), 'Test play')
    game = old
    return
  }
  if (id === 'dozer') {
    const neighbors = structuredClone(standard)
    assert.equal(neighbors.weights[0][slot], 40)
    const legacy = structuredClone(neighbors)
    for (const row of [legacy.from, ...legacy.weights]) row.pop()
    assert(validRules({ ...defaults, neighbors: legacy }))
    neighbors.weights[0] = kinds.map((k) => Number(k === id))
    game = new Game({
      difficulty: 0,
      seed: 49,
      round: 1,
      bank: 0,
      rules: { ...defaults, neighbors },
    })
    assert.equal(game.owners[0].kind, id)
    rest(game, game.owners[0], behavior.awake)
    const copy = decode(encode(game))
    assert.equal(copy.owners[0].kind, id)
    assert.equal(copy.owners[0].special.phase, 'sleep')
    alert(copy.owners[0], start)
    assert.equal(copy.owners[0].special.phase, 'wake')
    rest(copy, copy.owners[0], behavior.wake)
    assert.equal(copy.owners[0].special.phase, 'idle')
  } else if (id === 'lagoon') {
    const houses = structuredClone(presets)
    houses[0].weights.fill(0)
    houses[0].weights[slot] = 100
    const rules = { ...defaults, houses }
    assert(validRules(rules))
    assert.equal(chooseTheme(defaults, 0, choice, 31), choice)
    assert.equal(chooseTheme(rules, 0, 6, 31), choice)
    assert.equal(new Profile('{"theme":6}').theme, 6)
    assert.deepEqual(
      new Profile(JSON.stringify({ theme: choice, visited: [6, choice] }))
        .visited,
      [choice],
    )
    game = new Game({
      difficulty: 0,
      seed: 31,
      round: 1,
      bank: 0,
      rules,
      previous: [],
      theme: choice,
    })
    assert.deepEqual(
      game.mechanisms.map((row) =>
        row.map((m) => [devices[m.kind].effect, m.cells, m.angle]),
      ),
      new Game({
        difficulty: 0,
        seed: 31,
        round: 1,
        bank: 0,
        rules,
        previous: [],
        theme: 3,
      }).mechanisms.map((row) =>
        row.map((m) => [devices[m.kind].effect, m.cells, m.angle]),
      ),
    )
    assert.equal(decode(encode(game)).theme, choice)
    assert.equal(new Duo(0, rules, game).players[1].theme, choice)
    const { connect, room } = roomFixture(t, rules)
    assert.equal(
      connect('a', '&create=0&theme=' + choice + '&style=coop').status,
      101,
    )
    assert.equal(room.game.players[0].theme, choice)
    game = new Game({
      difficulty: 0,
      seed: 31,
      round: 1,
      bank: 0,
      rules,
      previous: [],
      theme: choice,
    })
    return
  } else if (id === 'pull') {
    game = findGame(1, (g) => [...g.floor.items.values()].includes('test-pull'))
    const item = [...game.floor.items].find(([, v]) => v === 'test-pull')
    assert(item)
    game.p = pos(item[0])
    game.tick(1 / 60)
    assert.deepEqual(timerBars(game), [{ icon: '🌀', left: 7, maximum: 7 }])
    const copy = decode(encode(game))
    assert.deepEqual(timerBars(copy), timerBars(game))
    copy.advancePlayer(7.1, 0, 0)
    assert.deepEqual(timerBars(copy), [])
  } else {
    game = findGame(0, (g) => g.items.soap.id === id)
    game.p = pos(game.floor.fun.soap)
    assert.match(actionLabel(game), /foam/)
    game.action()
    game.p = pos(start)
    assert.match(actionLabel(game), /foam/)
    game.action()
    assert.equal(game.floor.fun.bubbles, 4)
    assert(!repairable(game.items, 'puddle'))
    game.owners[0].enemy = pos(start)
    game.tick(1 / 60)
    assert.equal(game.owners[0].slip, 2.5)
    const mid = encode(game)
    advanceProps(game, 4)
    assert.equal(game.floor.fun.puddle, -1)
    game = decode(mid)
    assert.equal(game.floor.fun.victims, 1)
    assert.equal(game.items.soap.id, id)
  }
})

if (process.env.CATALOG_BROWSER === '1')
  test('render the generated game and dashboard', async (t) => {
    const { chromium, expect } = await import('@playwright/test')
    const browser = await chromium.launch({ channel: process.env.PW_CHANNEL })
    t.after(() => browser.close())
    const page = await browser.newPage({
      locale: 'fr-FR',
      hasTouch: true,
      viewport: { width: 768, height: 1024 },
      reducedMotion: 'reduce',
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto(pathToFileURL(resolve('Panique.html')).href)
    if (id === 'language') {
      await page.tap('#playerLanguage')
      const option = page.locator('#choices button[value=zz]')
      await expect(option).toHaveText('Test language')
      await option.tap()
      await expect(page.locator('html')).toHaveAttribute('lang', 'zz')
    }
    await page.tap('#shuffle')
    await page.tap('#saveProfile')
    if (id === 'language') {
      await page.reload()
      await expect(page.locator('#go')).toHaveText('Test play')
      await page.addInitScript(() =>
        localStorage.setItem('panique-language', 'zz'),
      )
    }
    if (id === 'lagoon') {
      for (let i = 0; i < choice; i++) await page.tap('#theme')
      await expect(page.locator('#theme')).toContainText(id)
    }
    await page.evaluate(
      (raw) => localStorage.setItem('panique-run-v1', raw),
      encode(game),
    )
    await page.reload()
    await page.tap('#continue')
    if (!game.elapsed) await expect(page.locator('#briefing')).toBeVisible()
    if (id === 'dozer') {
      await expect(page.locator('#houseCast [data-kind=dozer]')).toContainText(
        id,
      )
      await expect(
        page.locator('#houseCast [data-kind=dozer] canvas'),
      ).toBeVisible()
    }
    if (id === 'lagoon') {
      await expect(page.locator('#briefTitle')).toContainText(id)
      await expect(
        page.locator('#houseGuide [data-mechanism=jet]'),
      ).toBeVisible()
    }
    if (!game.elapsed) await page.keyboard.press('Enter')
    await expect(page.locator('#pause')).toBeVisible()
    if (id === 'pull' || id === 'foam') {
      if (id === 'pull')
        await expect(page.locator('#effects')).toContainText('🌀')
      await page.tap('#pause')
      const read = () =>
        page.evaluate(() => localStorage.getItem('panique-run-v1'))
      const paused = await read()
      const saved = decode(paused)
      if (id === 'pull') {
        assert.equal(saved.powerSources.magnet, id)
        assert(saved.magnet > 0 && saved.magnet <= 7)
      } else {
        assert.equal(saved.items.soap.id, id)
        assert.equal(saved.floor.fun.victims, 1)
        assert(saved.floor.fun.bubbles > 0 && saved.floor.fun.bubbles <= 4)
      }
      await page.setViewportSize({ width: 1024, height: 768 })
      await expect(page.locator('#home')).toBeVisible()
      assert.equal(await read(), paused)
      await page.reload()
      await page.tap('#continue')
      await expect(page.locator('#pause')).toBeVisible()
      if (id === 'pull')
        await expect(page.locator('#effects')).toContainText('🌀')
    }
    if (id === 'dozer') {
      await page.keyboard.press('Escape')
      await page.tap('#home')
      await page.tap('#shop')
      await page.tap('#neighborsTab')
      await expect(page.locator('#goods [data-kind=dozer]')).toContainText(id)
    }
    const html = (await import('../../server/dashboard.generated.ts')).default
    await page.route('http://127.0.0.1:8791/**', (r) =>
      r.request().url().endsWith('/data')
        ? r.fulfill({
            json: {
              rules: defaults,
              role: 'admin',
              stats: [],
              history: [],
              profiles: 0,
              revision: 0,
            },
          })
        : r.fulfill({ contentType: 'text/html', body: html }),
    )
    await page.goto('http://127.0.0.1:8791/pilotage/')
    await expect(page.locator('#content')).toBeVisible()
    if (id === 'language') {
      await expect(page.locator('h1')).toHaveText('Test dashboard')
      await expect(page.locator('#neighbors')).toContainText('Test athlete')
    }
    if (id === 'dozer')
      await expect(page.locator('#neighbors')).toContainText(id)
    if (id === 'lagoon') await expect(page.locator('#houses')).toContainText(id)
    await page.setViewportSize({ width: 1024, height: 768 })
    await page.keyboard.press('Tab')
    assert.deepEqual(errors, [])
  })
