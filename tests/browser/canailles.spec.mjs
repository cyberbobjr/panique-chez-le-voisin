import { test, expect } from '@playwright/test'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { Game, pos } from '../../shared/domain/game.ts'
import { encode } from '../../frontend/application/snapshot.ts'

const url = pathToFileURL(resolve('Panique.html')).href
test.use({
  launchOptions: { executablePath: process.env.PW_EXECUTABLE_PATH },
  channel: process.env.PW_CHANNEL,
  hasTouch: true,
  locale: 'fr-FR',
  viewport: { width: 768, height: 1024 },
  offline: true,
})
test('sound preference and accessible label survive offline reloads', async ({ page }) => {
  await page.goto(url)
  await page.tap('#shuffle')
  await page.tap('#saveProfile')
  const sound = page.locator('#sound')
  for (const [icon, label] of [['🔇', 'Activer le son'], ['🔊', 'Couper le son']]) {
    await sound.tap()
    await page.reload()
    await expect(sound).toHaveText(icon)
    await expect(sound).toHaveAccessibleName(label)
  }
})

test('1.6 autonome, bêtises, défi, rotation et reprise', async ({
  page,
}, info) => {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(url)
  await page.tap('#shuffle')
  await page.tap('#saveProfile')
  const g = new Game({ difficulty: 3, seed: 78, round: 5, bank: 120 })
  g.started = true
  g.p = pos(g.floor.fun.alarm)
  g.ghost = 25
  g.feats.tricks = 2
  g.feats.mission = 2
  await page.evaluate(
    (raw) => localStorage.setItem('panique-run-v1', raw),
    encode(g),
  )
  await page.reload()
  await page.tap('#continue')
  await expect(page.locator('#action')).toContainText('réveil')
  await page.tap('#action')
  await expect(page.locator('#toast')).toContainText('Farceur', {
    timeout: 9000,
  })
  await page.screenshot({ path: info.outputPath('portrait.png') })
  await page.keyboard.press('Escape')
  await expect(page.locator('#report')).toContainText('Fais 3 bêtises')
  await page.reload()
  await page.setViewportSize({ width: 1024, height: 768 })
  await page.tap('#continue')
  await page.keyboard.down('ArrowLeft')
  await page.waitForTimeout(200)
  await page.keyboard.up('ArrowLeft')
  await page.screenshot({ path: info.outputPath('paysage.png') })
  await page.tap('#pause')
  const saved = await page.evaluate(
    () => JSON.parse(localStorage.getItem('panique-run-v1')).game,
  )
  expect(saved.feats.tricks).toBe(3)
  expect(saved.round).toBe(5)
  expect(saved.p.x).toBeLessThan(g.p.x)
  expect(errors).toEqual([])
})
test('bilan et victoire, téléphone paysage', async ({ page }, info) => {
  await page.goto(url)
  await page.tap('#shuffle')
  await page.tap('#saveProfile')
  const g = new Game({ difficulty: 0, seed: 93 })
  g.costume = 10
  g.feats.hides = 2
  g.feats.traps = 3
  g.feats.escapes = 1
  const coins = [...g.floor.items].filter(([, v]) => v === 'coin')
  for (const [n] of coins.slice(1)) g.floor.items.delete(n)
  g.score = 19
  g.started = true
  g.p = pos(coins[0][0])
  await page.evaluate(
    (raw) => localStorage.setItem('panique-run-v1', raw),
    encode(g),
  )
  await page.reload()
  await page.tap('#continue')
  await expect(page.locator('#report canvas')).toBeVisible()
  await expect(page.locator('#report')).toContainText('Voisins piégés')
  await page.screenshot({ path: info.outputPath('victoire.png') })
  await page.setViewportSize({ width: 740, height: 360 })
  await page.screenshot({ path: info.outputPath('petit.png') })
  await page.tap('#go')
  await page.tap('#beginHouse')
  await expect(page.locator('#pause')).toBeVisible()
})

test('nouveautés après mise à jour, langues et lecture unique hors ligne', async ({
  page,
}) => {
  await page.goto(url)
  await page.tap('#shuffle')
  await page.tap('#saveProfile')
  await expect(page.locator('#whatsNew')).toBeHidden()
  const current = await page.textContent('#version')
  await page.evaluate(
    (version) => localStorage.removeItem('panique-news-' + version),
    current,
  )
  await page.reload()
  await expect(page.locator('#whatsNew')).toBeVisible()
  await expect(page.locator('#releaseNumber')).toHaveText(current)
  await expect(page.locator('#newsList li')).toHaveCount(4)
  await page.keyboard.press('Escape')
  await page.reload()
  await expect(page.locator('#whatsNew')).toBeHidden()
  const titles = new Set()
  for (const lang of ['fr', 'en', 'pt', 'es', 'de', 'it']) {
    await page.tap('#language')
    await page.tap('#choices button[value="' + lang + '"]')
    await page.tap('#help')
    await page.tap('#readNews')
    titles.add(await page.innerText('#newsTitle'))
    await page.tap('#closeNews')
    await page.tap('#close')
  }
  expect(titles.size).toBe(6)
})

test('boutique hors ligne, achat unique, onglets et reprise en costume', async ({
  page,
}) => {
  await page.goto(url)
  await page.tap('#shuffle')
  await page.tap('#saveProfile')
  await page.evaluate(() =>
    localStorage.setItem(
      'panique-collection-v1',
      JSON.stringify({ coins: 30, owned: [0, 1] }),
    ),
  )
  await page.reload()
  await page.tap('#shop')
  const shop = page.locator('#collection')
  await expect(shop).toBeVisible()
  expect(await shop.boundingBox()).toMatchObject({ width: 768, height: 1024 })
  const cards = page.locator('#goods button')
  await expect(cards).toHaveCount(6)
  await expect(cards.nth(5)).toBeDisabled()
  await cards.nth(2).tap()
  await cards.nth(0).tap()
  await cards.nth(2).tap()
  await expect(page.locator('#wallet')).toHaveText('10 🪙')
  await page.setViewportSize({ width: 740, height: 360 })
  await page.focus('#animalsTab')
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('#shopTab')).toBeFocused()
  await expect(cards).toHaveCount(11)
  await cards.nth(1).tap()
  await page.tap('#awardsTab')
  await expect(page.locator('#goods > div')).toHaveCount(35)
  await page.keyboard.press('Escape')
  await page.tap('#go')
  await page.tap('#beginHouse')
  await page.tap('#pause')
  await page.reload()
  await page.tap('#continue')
  await expect(page.locator('#pause')).toBeVisible()
  const run = await page.evaluate(
    () => JSON.parse(localStorage.getItem('panique-run-v1')).game,
  )
  expect(run).toMatchObject({ animal: 2, costume: 1 })
  expect(run.floors[0].fun).not.toHaveProperty('light')
})

test('boutique, six langues et 66 aperçus distincts', async ({ page }) => {
  await page.goto(url)
  await page.tap('#shuffle')
  await page.tap('#saveProfile')
  await page.evaluate(() =>
    localStorage.setItem(
      'panique-collection-v1',
      JSON.stringify({ coins: 150 }),
    ),
  )
  await page.reload()
  const labels = new Set()
  const pictures = new Set()
  for (const [i, lang] of ['fr', 'en', 'pt', 'es', 'de', 'it'].entries()) {
    await page.setViewportSize(
      i % 2 ? { width: 740, height: 360 } : { width: 320, height: 568 },
    )
    await page.tap('#language')
    await page.tap('#choices button[value="' + lang + '"]')
    await page.tap('#shop')
    labels.add(await page.innerText('#animalsTab'))
    if (i) await page.locator('#goods button').nth(i).tap()
    await page.tap('#shopTab')
    const images = await page
      .locator('#goods canvas')
      .evaluateAll((cs) => cs.map((c) => c.toDataURL()))
    images.forEach((img) => pictures.add(img))
    for (const id of ['shopTab', 'animalsTab', 'awardsTab', 'neighborsTab']) {
      await page.tap('#' + id)
      expect(
        await page
          .locator('#goods')
          .evaluate((el) => el.clientWidth === el.scrollWidth),
      ).toBe(true)
    }
    await page.tap('#done')
  }
  expect(labels.size).toBe(6)
  expect(pictures.size).toBe(66)
})
