import { test, expect } from '@playwright/test'
import { resolve } from 'node:path'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { Game, pos } from '../../shared/domain/game.ts'
import { encode } from '../../frontend/application/snapshot.ts'
import { advanceEvents, eventKinds } from '../../shared/domain/events.ts'
import { presets } from '../../shared/domain/settings.ts'
import { defaults } from '../../shared/domain/rules.ts'
import { t, setLanguage } from '../../frontend/adapters/browser/i18n.ts'
import manifest from '../../package.json' with { type: 'json' }

const url = pathToFileURL(resolve(process.env.SOLO_PATH || 'Panique.html')).href
const host = 'http://127.0.0.1:8791'
const output = process.env.HOUSE_EVIDENCE
function snap(page, info, name) {
  return page.screenshot({
    path: output
      ? resolve(output, name + '.png')
      : info.outputPath(name + '.png'),
  })
}
test.use({
  channel: process.env.PW_CHANNEL,
  locale: 'fr-FR',
  hasTouch: true,
  viewport: { width: 1180, height: 820 },
})
// Node shares the translation module across specs in the same worker.
test.beforeEach(() => { setLanguage('fr') })
async function profile(p, address = url) {
  await p.goto(address)
  await p.click('#shuffle')
  await p.click('#saveProfile')
  await expect(p.locator('#player')).toBeHidden()
}
async function load(p, g) {
  // pagehide checkpoints a live run. Pause it before installing a different fixture.
  if (
    (await p.locator('#pause').isVisible()) &&
    !(await p.locator('#menu').isVisible())
  )
    await p.keyboard.press('Escape')
  await p.evaluate(
    (s) => localStorage.setItem('panique-run-v1', s),
    typeof g === 'string' ? g : encode(g),
  )
  await p.reload()
  await p.tap('#continue')
}
const run = (p) =>
  p.evaluate(() => JSON.parse(localStorage.getItem('panique-run-v1')).game)
async function lang(p, code) {
  await p.tap('#language')
  await p.tap('#choices button[value="' + code + '"]')
}
test('autonomous upgrade, illustrated houses, train, jump, all events, keyboard, touch and floor change', async ({
  page: p,
  context,
}, info) => {
  test.setTimeout(80000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('request', (req) => {
    if (req.url().startsWith('http')) errors.push(req.url())
  })
  await context.setOffline(true)
  await profile(p)
  await expect(p.locator('#version')).toHaveText('v' + manifest.version)
  await p.tap('#modes button:nth-child(5)')
  await snap(p, info, 'accueil')
  await p.tap('#help')
  await p.tap('#readNews')
  await expect(p.locator('#newsList li')).toHaveCount(4)
  await snap(p, info, 'nouveautes')
  await p.tap('#closeNews')
  await p.tap('#close')
  const old = readFileSync('tests/fixtures/house11-v170.json', 'utf8')
  await load(p, old)
  await expect(p.locator('#pause')).toBeVisible()
  await p.tap('#pause')
  expect(await run(p)).toMatchObject({
    seed: 7890,
    generator: 1,
    bank: 458,
    round: 11,
  })
  await p.tap('#home')
  for (const [theme, name] of [
    'villa',
    'robots',
    'chateau',
    'aquarium',
    'patisserie',
    'jouets',
  ].entries()) {
    const g = new Game({
      difficulty: 4,
      seed: theme ? 1 : 38,
      round: 1,
      bank: 0,
      rules: defaults,
      previous: [],
      theme,
    })
    const train = g.mechanisms[0].find((m) => m.kind === 'train')
    if (train) Object.assign(train, { phase: 'active', t: 0.5 })
    if (theme === 2)
      g.mechanisms[0].find((m) => m.kind === 'passage').phase = 'open'
    if (theme === 3)
      Object.assign(
        g.mechanisms[0].find((m) => m.kind === 'jet'),
        { phase: 'active', t: 0 },
      )
    await load(p, g)
    await expect(p.locator('#briefing')).toBeVisible()
    if (theme === 0) await snap(p, info, 'presentation')
    await p.keyboard.press('Enter')
    await expect(p.locator('#pause')).toBeVisible()
    await p.waitForTimeout(140)
    expect((await run(p)).theme).toBe(theme)
    await snap(p, info, name)
    if (train) {
      await snap(p, info, 'train')
      const spring = g.mechanisms[0].find((m) => m.kind === 'spring')
      g.started = true
      g.p = pos(spring.n)
      await load(p, g)
      await expect(p.locator('#action')).toContainText('Sauter')
      await p.keyboard.press('Space')
      await p.waitForTimeout(245)
      await snap(p, info, 'saut')
      await p.waitForTimeout(650)
      await p.tap('#pause')
      expect((await run(p)).neighborhood.awards).toContain('jump')
    }
  }
  for (const [i, kind] of eventKinds.entries()) {
    const g = new Game({
      difficulty: 4,
      seed: 1,
      round: 1,
      bank: 0,
      rules: defaults,
      previous: [],
      theme: i + 1,
    })
    g.started = true
    Object.assign(g.calendar, {
      kind,
      phase: 'warning',
      left: 3,
      duration: kind === 'rain' ? 15 : 12,
      serial: 1,
    })
    if (i === 0) {
      await load(p, g)
      await expect(p.locator('#event')).toContainText('Bientôt')
      await snap(p, info, 'annonce')
    }
    advanceEvents([g], 4.5)
    await load(p, g)
    await expect(p.locator('#event')).toContainText(t('ev.' + kind))
    await p.waitForTimeout(200)
    await snap(p, info, kind)
    await p.tap('#pause')
    const before = (await run(p)).calendar.left
    await p.waitForTimeout(140)
    await p.reload()
    await p.tap('#continue')
    await expect(p.locator('#event')).toBeVisible()
    await p.tap('#pause')
    const resumed = (await run(p)).calendar
    expect(resumed.kind).toBe(kind)
    expect(resumed.left).toBeLessThanOrEqual(before)
    expect(resumed.left).toBeGreaterThan(before - 1)
  }
  const g = new Game({
    difficulty: 3,
    seed: 31,
    round: 11,
    bank: 460,
    rules: defaults,
    previous: [],
    theme: 0,
  })
  g.started = true
  Object.assign(g.calendar, {
    kind: 'clean',
    phase: 'warning',
    left: 2,
    duration: 12,
    serial: 1,
  })
  advanceEvents([g], 3)
  g.p = pos(g.floor.up)
  await load(p, g)
  await expect(p.locator('#action')).toContainText('Monter')
  await p.tap('#action')
  await p.tap('#pause')
  expect((await run(p)).z).toBe(1)
  await p.reload()
  await p.tap('#continue')
  await expect(p.locator('#action')).toContainText('Descendre')
  await p.keyboard.press('Space')
  await p.waitForTimeout(200)
  await snap(p, info, 'reprise')
  await p.tap('#pause')
  expect((await run(p)).z).toBe(0)
  await p.tap('#home')
  await p.tap('#shop')
  await p.tap('#awardsTab')
  await expect(p.locator('#goods > div')).toHaveCount(35)
  await p.locator('#goods > div').last().scrollIntoViewIfNeeded()
  await snap(p, info, 'succes')
  await p.tap('#done')
  await lang(p, 'de')
  await p.setViewportSize({ width: 360, height: 740 })
  const touch = new Game({
    difficulty: 4,
    seed: 34,
    round: 1,
    bank: 0,
    rules: defaults,
    previous: [],
    theme: 4,
  })
  touch.started = true
  await load(p, touch)
  await expect(p.locator('#overview')).toBeVisible()
  const cdp = await context.newCDPSession(p)
  const box = await p.locator('#stick').boundingBox()
  const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  const send = (type, touchPoints) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  await send('touchStart', [point])
  await send('touchMove', [{ ...point, x: point.x - 10 }])
  await p.waitForTimeout(360)
  await send('touchEnd', [])
  await snap(p, info, 'portrait-de')
  await p.tap('#pause')
  const x = (await run(p)).p.x
  expect(x).toBeLessThan(13.5)
  await p.tap('#go')
  await p.setViewportSize({ width: 740, height: 360 })
  await p.waitForTimeout(240)
  await p.tap('#pause')
  expect((await run(p)).p.x).toBe(x)
  await p.tap('#go')
  await p.setViewportSize({ width: 1024, height: 768 })
  await p.waitForTimeout(210)
  await snap(p, info, 'paysage-de')
  expect(errors).toEqual([])
})

test('dashboard translations and two live clients lose the link across warning and active phases', async ({
  browser,
  page,
  request,
}, info) => {
  test.setTimeout(55000)
  const guest = await browser.newPage({
    locale: 'fr-FR',
    viewport: { width: 1024, height: 768 },
  })
  const read = async () => (await request.get(host + '/pilotage/data')).json()
  const save = (rules, revision) =>
    request.put(host + '/pilotage/data', {
      data: { rules, revision },
      headers: { Origin: host },
    })
  const previous = await read()
  const houses = structuredClone(presets)
  Object.assign(houses[3], { delay: 8, warning: 8, events: [0, 1, 0, 0, 0] })
  const errors = []
  try {
    expect(
      (await save({ ...defaults, houses }, previous.revision)).status(),
    ).toBe(200)
    for (const code of ['fr', 'en', 'pt', 'es', 'de', 'it']) {
      await page.goto(host + '/pilotage/')
      await page.evaluate(
        (c) => localStorage.setItem('panique-language', c),
        code,
      )
      await page.reload()
      await page.locator('#houses summary').nth(3).click()
      const fields = page.locator('#houses details').nth(3)
      setLanguage(code)
      await expect(fields).toContainText(t('ev.rain'))
      expect(await fields.innerText()).not.toMatch(/houses\.|ev\.|theme\./)
      if (code === 'fr') {
        await fields.scrollIntoViewIfNeeded()
        await snap(page, info, 'pilotage')
      }
    }
    await page.evaluate(() => localStorage.setItem('panique-language', 'fr'))
    for (const p of [page, guest]) {
      p.on('pageerror', (e) => errors.push(e.message))
      await p.route('**/api/player', (r) => r.fulfill({ json: { ok: true } }))
      await profile(p, host)
      await p.click('#duo')
    }
    await page.click('#duoModes button:nth-child(5)')
    await page.click('#createRoom')
    await expect(page.locator('#shareCode')).toHaveText(/^[A-Z2-9]{6}$/)
    await guest.fill('#roomCode', await page.textContent('#shareCode'))
    await guest.click('#enterRoom')
    await page.click('#beginHouse')
    await guest.click('#beginHouse')
    for (const [i, p] of [page, guest].entries()) {
      await expect(p.locator('#event')).toContainText(
        i ? 'Attrape' : 'Bientôt',
        { timeout: 15000 },
      )
      await snap(p, info, 'duo-' + (i + 1))
      await p.context().setOffline(true)
      await expect((i ? page : guest).locator('#duoStatus')).toContainText(
        'Reconnexion',
      )
      await p.context().setOffline(false)
      for (const client of [page, guest]) {
        await expect(client.locator('#lobby')).toBeHidden({ timeout: 8000 })
        await expect(client.locator('#event')).toContainText('Pluie de pièces')
      }
    }
    await page.click('#pause')
    await page.click('#quitDuo')
    expect(errors).toEqual([])
  } finally {
    await guest.close()
    await page.context().setOffline(false)
    const current = await read()
    if (current.revision === previous.revision + 1)
      expect((await save(previous.rules, current.revision)).ok()).toBe(true)
  }
})

for (const kind of eventKinds)
  test(
    kind + ' warning, active and calm keep the board and controls still',
    async ({ page: p }, info) => {
      await profile(p)
      for (const [width, height] of [
        [740, 360],
        [360, 740],
        [1024, 768],
      ]) {
        await p.setViewportSize({ width, height })
        let initial
        for (const phase of ['calm', 'warning', 'active', 'calm']) {
          const g = new Game({
            difficulty: 4,
            seed: 1,
            round: 1,
            bank: 0,
            rules: defaults,
            previous: [],
            theme: 5,
          })
          g.started = true
          Object.assign(g.calendar, {
            kind,
            phase,
            left: 3,
            duration: kind === 'rain' ? 15 : 12,
            serial: 1,
          })
          if (phase === 'active') {
            g.calendar.phase = 'warning'
            advanceEvents([g], 4)
          }
          await load(p, g)
          const banner = p.locator('#event')
          if (phase === 'calm') await expect(banner).toBeHidden()
          else await expect(banner).toContainText(t('ev.' + kind))
          const boxes = () =>
            p.evaluate(() =>
              ['#view', '#stick', '#pause'].map((selector) => {
                const { x, y, width, height } = document
                  .querySelector(selector)
                  .getBoundingClientRect()
                return [x, y, width, height]
              }),
            )
          await p.evaluate(
            () =>
              new Promise((resolve) =>
                requestAnimationFrame(() => requestAnimationFrame(resolve)),
              ),
          )
          initial ??= await boxes()
          expect(await boxes()).toEqual(initial)
          if (phase === 'active') {
            const bounds = await banner.boundingBox()
            expect(bounds.y + bounds.height).toBeLessThanOrEqual(initial[0][1])
            await snap(p, info, kind + '-' + width)
          }
        }
      }
    },
  )
