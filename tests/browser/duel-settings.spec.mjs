import { expect, test } from '@playwright/test'
import { resolve } from 'node:path'
import {
  defaults,
  duelLimits,
  duelSettings,
} from '../../frontend/domain/rules.ts'

const host = 'http://127.0.0.1:8791'
test.use({
  baseURL: host,
  channel: process.env.PW_CHANNEL,
  hasTouch: true,
  viewport: { width: 1180, height: 820 },
})

test('Duel control panel translates old settings and preserves validation, revision and history', async ({
  page,
  request,
}, info) => {
  const read = async () => (await request.get('/pilotage/data')).json()
  const write = (rules, revision) =>
    request.put('/pilotage/data', {
      headers: { Origin: host },
      data: { rules, revision },
    })
  const old = await read()
  const legacy = { ...old.rules }
  delete legacy.duel
  const panel = page.locator('section[aria-labelledby="duelTitle"]')
  const field = (key) => panel.locator('[name="duel.' + key + '"]')
  const custom = { seconds: 75, respawn: 4, immunity: 2, reconnect: 30 }
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  expect((await write(legacy, old.revision)).status()).toBe(200)
  try {
    await page.goto('/pilotage/')
    for (const [locale, title] of Object.entries({
      fr: 'Duel privé',
      en: 'Private Duel',
      pt: 'Duelo privado',
      es: 'Duelo privado',
      de: 'Privates Duell',
      it: 'Duello privato',
    })) {
      await page.evaluate(
        (code) => localStorage.setItem('panique-language', code),
        locale,
      )
      await page.reload()
      await expect(panel.getByRole('heading')).toHaveText(title)
      await expect(panel).toBeVisible()
      await expect(panel).not.toContainText('duel.')
      for (const [key, [min, max]] of Object.entries(duelLimits)) {
        await expect(field(key)).toHaveValue(
          String(duelSettings(defaults)[key]),
        )
        await expect(field(key)).toHaveAttribute('min', String(min))
        await expect(field(key)).toHaveAttribute('max', String(max))
      }
      if (locale === 'fr') {
        await panel.scrollIntoViewIfNeeded()
        const path = process.env.DUEL_EVIDENCE
          ? resolve(process.env.DUEL_EVIDENCE, 'pilotage.png')
          : info.outputPath('pilotage.png')
        await page.screenshot({ path })
      }
      if (locale === 'de') {
        await page.setViewportSize({ width: 360, height: 740 })
        expect(
          await panel.evaluate((el) => el.scrollWidth <= el.clientWidth),
        ).toBe(true)
        await page.setViewportSize({ width: 1180, height: 820 })
      }
      await field('seconds').fill('15')
      await field('respawn').fill('12')
      await page.tap('#save')
      await expect(page.locator('#status')).not.toContainText('#')
      await expect(page.locator('#status')).not.toContainText('duel.')
    }
    const revision = old.revision + 1
    expect((await read()).revision).toBe(revision)
    for (const [key, value] of Object.entries(custom))
      await field(key).fill(String(value))
    page.once('dialog', (dialog) => dialog.accept())
    await page.locator('#save').press('Enter')
    await expect(page.locator('#log').first()).toContainText(
      '#' + (revision + 1),
    )
    const current = await read()
    expect(current.rules.duel).toEqual(custom)
    expect(current.history[0].revision).toBe(revision + 1)
    expect((await write(legacy, revision)).status()).toBe(409)
    expect((await (await request.get('/api/rules')).json()).duel).toEqual(
      custom,
    )
    await page.tap('#default')
    await expect(field('seconds')).toHaveValue('180')
    await page.route('**/pilotage/data', (route) =>
      route.fulfill({ json: { ...current, role: 'reader' } }),
    )
    await page.reload()
    await expect(field('seconds')).toHaveValue('75')
    await expect(field('seconds')).toBeDisabled()
    await expect(page.locator('#save')).toBeDisabled()
    expect(errors).toEqual([])
  } finally {
    expect((await write(old.rules, (await read()).revision)).ok()).toBe(true)
  }
})
