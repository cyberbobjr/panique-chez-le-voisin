import { test, expect } from '@playwright/test'
import {
  animals,
  costumes,
  awards,
  themes,
  themeChoices,
} from '../../shared/domain/profile.ts'
import { avatars } from '../../shared/domain/identity.ts'
import {
  t,
  setLanguage,
  languages,
} from '../../frontend/adapters/browser/i18n.ts'
import { Game } from '../../shared/domain/game.ts'
import { encode } from '../../frontend/application/snapshot.ts'

test.use({
  launchOptions: { executablePath: process.env.PW_EXECUTABLE_PATH },
  channel: process.env.PW_CHANNEL,
  hasTouch: true,
  locale: 'fr-FR',
  offline: true,
  reducedMotion: 'reduce',
})
const url = new URL('../../Panique.html', import.meta.url).href

test('menu, external links and actual mechanisms in six languages offline', async ({
  page,
}, info) => {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(url)
  await page.tap('#shuffle')
  setLanguage('fr')
  for (const [i, id] of avatars.entries())
    await expect(page.locator('#avatars button').nth(i)).toHaveAccessibleName(
      t(costumes[id].name),
    )
  await page.tap('#saveProfile')
  await expect(page.locator('#links a')).toHaveCount(2)
  for (const [i, href] of [
    'https://github.com/cyberbobjr/panique-chez-le-voisin',
    'https://ko-fi.com/batmanfr',
  ].entries()) {
    const link = page.locator('#links a').nth(i)
    await expect(link).toHaveAttribute('href', href)
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    await expect(link).toHaveAttribute('target', '_blank')
  }
  for (const [id, theme] of themeChoices.entries()) {
    if (id) await page.tap('#theme')
    await expect(page.locator('#theme')).toHaveText(t(theme))
  }
  await page.tap('#theme')
  await expect(page.locator('#theme')).toHaveText(t(themes[0]))
  await page.tap('#modes button:last-child')
  for (const [i, code] of languages.entries()) {
    const theme = i % themes.length
    const [width, height] = [
      [1024, 768],
      [768, 1024],
      [640, 360],
      [375, 667],
      [320, 568],
      [568, 320],
    ][i % 6]
    await page.setViewportSize({ width, height })
    setLanguage(code)
    await page.tap('#language')
    await page.tap('#choices button[value="' + code + '"]')
    await expect(page.locator('#links')).toHaveAccessibleName(
      t('links.external'),
    )
    await expect(page.locator('#modes button:last-child')).toHaveText(
      t('mode.surprises'),
    )
    await page.tap('#modes button:last-child')
    await expect(page.locator('#details')).toContainText(
      t('mode.surprisesHint'),
    )
    await expect(page.locator('#details')).toContainText('40')
    const overflow = await page.evaluate(() =>
      [...document.querySelectorAll('#modes button,#theme,#menu,#links')]
        .filter((el) => el.scrollWidth > el.clientWidth)
        .map((el) => el.id || el.textContent),
    )
    expect(overflow).toEqual([])
    await expect(page.locator('#tools')).toBeInViewport({ ratio: 1 })
    await page.screenshot({ path: info.outputPath('home-' + code + '.png') })
    const g = new Game({
      difficulty: 4,
      seed: 725 + theme,
      round: 1,
      bank: 0,
      previous: [],
      theme,
    })
    await page.evaluate(
      (raw) => localStorage.setItem('panique-run-v1', raw),
      encode(g),
    )
    await page.reload()
    await expect(page.locator('#modes button:last-child')).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await page.tap('#continue')
    await expect(page.locator('#briefTitle')).toHaveText(
      t(themes[theme]).split(' ').slice(1).join(' '),
    )
    await expect(page.locator('#houseEvents')).toContainText(
      t('event.upcoming'),
    )
    const present = new Set(g.mechanisms.flat().map((m) => m.kind))
    if (g.neighborhood.dog?.phase === 'sleep') present.add('sleepDog')
    await expect(page.locator('#houseGuide li')).toHaveText(
      [...present].map((kind) => t('mech.' + kind)),
    )
    await expect(page.locator('#beginHouse')).toBeInViewport({ ratio: 1 })
    expect(
      await page
        .locator('#briefBody')
        .evaluate((el) => el.scrollWidth - el.clientWidth),
    ).toBe(0)
    await page.screenshot({ path: info.outputPath('intro-' + code + '.png') })
    await page.keyboard.press('Escape')
  }
  await page.tap('#continue')
  await page.keyboard.press('Enter')
  await page.tap('#pause')
  await expect(page.locator('#links')).toBeHidden()
  await page.reload()
  await page.tap('#continue')
  await expect(page.locator('#pause')).toBeVisible()
  await expect(page.locator('#briefing')).toBeHidden()
  expect(errors).toEqual([])
})

test('shop translates animals, outfits and badge details offline', async ({
  page,
}) => {
  await page.goto(url)
  await page.tap('#shuffle')
  await page.tap('#saveProfile')
  for (const code of languages) {
    setLanguage(code)
    await page.tap('#language')
    await page.tap('#choices button[value="' + code + '"]')
    await page.tap('#shop')
    const names = page.locator('#goods strong')
    await expect(names).toHaveText(animals.map(({ name }) => t(name)))
    await page.tap('#shopTab')
    await expect(names).toHaveText(costumes.map(({ name }) => t(name)))
    await page.tap('#awardsTab')
    await expect(names).toHaveText(awards.map(([, title]) => '🔒 ' + t(title)))
    await expect(page.locator('#goods small')).toHaveText(
      awards.map(([, , detail]) => t(detail)),
    )
    await page.tap('#done')
  }
})
