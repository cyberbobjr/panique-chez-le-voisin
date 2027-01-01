import { test, expect } from '@playwright/test'
import { kinds } from '../../frontend/domain/neighbors.ts'
import { themes } from '../../frontend/domain/profile.ts'

const host = 'http://127.0.0.1:8791'
test.use({ channel: process.env.PW_CHANNEL, locale: 'fr-FR', hasTouch: true })

for (const [width, height] of [
  [768, 1024],
  [1024, 768],
]) {
  test(
    'catalog navigation with touch and keyboard at ' + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height })
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      await page.goto(host)
      await page.tap('#shuffle')
      await page.tap('#saveProfile')
      await page.tap('#theme')
      const theme = page.locator('#theme')
      const first = await theme.innerText()
      await theme.press('Enter')
      await expect(theme).not.toHaveText(first)
      await page.tap('#go')
      await expect(page.locator('#houseCast canvas').first()).toBeVisible()
      await expect(page.locator('#houseBadge')).toBeVisible()
      await page.keyboard.press('Enter')
      await page.tap('#pause')
      await page.tap('#home')
      await page.tap('#shop')
      await page.locator('#neighborsTab').press('Enter')
      await expect(page.locator('#goods .neighbor')).toHaveCount(kinds.length)
      await expect(
        page.locator('#goods [data-kind] canvas').first(),
      ).toBeVisible()
      await page.goto(host + '/pilotage/')
      await expect(page.locator('#neighbors tbody tr')).toHaveCount(
        kinds.length,
      )
      const field = page.locator('#neighbors input').first()
      await field.tap()
      const before = Number(await field.inputValue())
      await field.press('ArrowUp')
      await expect(field).toHaveValue(String(before + 1))
      await field.press('ArrowDown')
      const panel = page.locator('#houses details').first()
      await panel.locator('summary').tap()
      await expect(
        panel.locator('.fields').first().locator('input'),
      ).toHaveCount(themes.length)
      await panel.locator('summary').press('Space')
      await expect(panel.locator('.fields').first()).toBeHidden()
      expect(errors).toEqual([])
    },
  )
}
