import { test, expect } from '@playwright/test'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { Game, pos, start } from '../../shared/domain/game.ts'
import { encode } from '../../frontend/application/snapshot.ts'

const url = pathToFileURL(resolve('Panique.html')).href
test.use({
  launchOptions: { executablePath: process.env.PW_EXECUTABLE_PATH },
  channel: process.env.PW_CHANNEL,
  hasTouch: true,
  locale: 'fr-FR',
  offline: true,
  viewport: { width: 1024, height: 768 },
})

async function prepare(page, g) {
  await page.goto(url)
  await page.tap('#shuffle')
  await page.tap('#saveProfile')
  await page.evaluate(
    (raw) => localStorage.setItem('panique-run-v1', raw),
    encode(g),
  )
  await page.reload()
  await page.tap('#continue')
}

test('maison 11, départ différé, friandise, reprise hors ligne et album', async ({
  page,
}, info) => {
  const g = new Game({ difficulty: 3, seed: 31, round: 11, bank: 460 })
  g.kit.treat = true
  g.neighborhood.treat = -1
  g.neighborhood.dog.p = pos(start - 1)
  Object.assign(g.owners[1].special, { phase: 'sleep', left: 5 })
  const p = page,
    run = () =>
      p.evaluate(() => JSON.parse(localStorage.getItem('panique-run-v1')).game)
  const snap = (name) => p.screenshot({ path: info.outputPath(name + '.png') })
  await prepare(p, g)
  await p.waitForSelector('#houseCast [data-kind=dog]')
  await p.waitForTimeout(300)
  if ((await run()).elapsed !== 0) throw Error('Départ anticipé')
  await p.keyboard.press('Enter')
  await p.waitForSelector('#action.ready')
  await snap('friandise')
  await p.tap('#action')
  await p.waitForTimeout(180)
  await p.tap('#pause')
  const paused = await run()
  if (paused.kit.treat || paused.neighborhood.dog.phase !== 'eat')
    throw Error('Interaction')
  const stats = () =>
    p.evaluate(() => JSON.parse(localStorage.getItem('panique-collection-v1')))
  if (!(await stats()).unlocked.includes('goodDog')) throw Error('Succès')
  await p.reload()
  await p.tap('#continue')
  await p.waitForSelector('#pause')
  if (await p.isVisible('#briefing')) throw Error('Introduction répétée')
  await p.keyboard.down('Shift')
  await p.keyboard.down('ArrowLeft')
  await p.waitForTimeout(280)
  await p.keyboard.up('ArrowLeft')
  await p.keyboard.up('Shift')
  await p.waitForTimeout(1300)
  await snap('partie')
  await p.keyboard.press('Escape')
  const after = await run()
  if (
    after.p.x >= paused.p.x ||
    after.neighborhood.dog.left >= paused.neighborhood.dog.left
  )
    throw Error('Reprise')
  const metric = await p.innerText('#performance')
  await p.tap('#home')
  await p.tap('#shop')
  await p.tap('#neighborsTab')
  await snap('album')
  const data = await stats()
  if (
    data.album.dog.met !== 1 ||
    (await p.locator('#goods .mystery').count()) !== 4
  )
    throw Error('Album')
  await p.tap('#done')

  expect(metric).toMatch(/WebGL|Canvas/)
})

test('lecture des trois portraits, téléphone, tablette, clavier et six langues', async ({
  page,
}) => {
  await prepare(page, new Game({ difficulty: 3, seed: 31, round: 11, bank: 460 }))
  await page.tap('#leaveHouse')
  const labels = new Set()
  for (const [i, l] of ['fr', 'en', 'pt', 'es', 'de', 'it'].entries()) {
    await page.setViewportSize(
      [
        { width: 768, height: 1024 },
        { width: 1024, height: 768 },
        { width: 320, height: 568 },
        { width: 640, height: 360 },
        { width: 375, height: 667 },
        { width: 740, height: 360 },
      ][i],
    )
    await page.tap('#language')
    await page.tap('#choices button[value="' + l + '"]')
    await page.tap('#continue')
    await expect(page.locator('#houseCast canvas')).toHaveCount(3)
    await expect(page.locator('#houseTitle')).toContainText('11')
    await expect(page.locator('#beginHouse')).toBeInViewport({ ratio: 1 })
    labels.add(await page.innerText('#beginHouse'))
    expect(
      await page
        .locator('#houseCast')
        .evaluate((e) => e.scrollWidth - e.clientWidth),
    ).toBe(0)
    await page.keyboard.press('Escape')
    await expect(page.locator('#briefing')).toBeHidden()
  }
  expect(labels.size).toBe(6)
})

test('victoire à deux personnalités et préparation unique de la maison suivante', async ({
  page,
}) => {
  const g = new Game({ difficulty: 3, seed: 31, round: 11, bank: 460 })
  const coin = [...g.floor.items].find(([, v]) => v === 'coin')[0]
  for (const f of g.floors)
    for (const [n, v] of f.items)
      if (v === 'coin' && (f !== g.floor || n !== coin)) f.items.delete(n)
  g.score = g.total - 1
  g.p = pos(coin)
  await prepare(page, g)
  await page.tap('#beginHouse')
  await expect(page.locator('#report')).toContainText('Sacré duo')
  await page.tap('#go')
  await expect(page.locator('#houseTitle')).toContainText('12')
  await page.reload()
  await page.tap('#continue')
  await expect(page.locator('#houseTitle')).toContainText('12')
  const profile = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('panique-collection-v1')),
  )
  expect(profile.album.dog).toEqual({ met: 1, won: 1 })
  expect(profile.unlocked).toContain('pair')
})
