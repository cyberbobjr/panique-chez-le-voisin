import { test, expect } from '@playwright/test'
import { resolve } from 'node:path'
import {
  t,
  setLanguage,
  languages,
} from '../../frontend/adapters/browser/i18n.ts'

const host = 'http://127.0.0.1:8791'
test.use({
  channel: process.env.PW_CHANNEL,
  hasTouch: true,
  locale: 'fr-FR',
  viewport: { width: 1024, height: 768 },
})

async function capture(p, info, name) {
  const path = process.env.DUEL_EVIDENCE
    ? resolve(process.env.DUEL_EVIDENCE, name + '.png')
    : info.outputPath(name + '.png')
  await p.screenshot({ path })
}
async function start(p, errors) {
  p.on('pageerror', (e) => errors.push(e.message))
  await p.route('**/api/player', (r) => r.fulfill({ json: { ok: true } }))
  await p.route('**/api/availability', (r) =>
    r.fulfill({ json: { available: true, owned: true, suspended: false } }),
  )
  await p.goto(host)
  await p.click('#shuffle')
  await p.click('#saveProfile')
  await p.click('#duo')
}
async function measure(page) {
  await page.addInitScript(() => {
    window.WebSocket = class extends WebSocket {
      constructor(...args) {
        super(...args)
        let at = 0
        const send = this.send.bind(this)
        this.send = (data) => {
          if (data !== 'ping' && JSON.parse(data).type === 'pause')
            at = performance.now()
          if (window.testLag) setTimeout(() => send(data), window.testLag)
          else send(data)
        }
        this.addEventListener('message', (e) => {
          const data = JSON.parse(e.data)
          if (data.event === 'pause' && at)
            window.testPauseMs = performance.now() - at
          if (data.frame) {
            window.seed = data.frame.seed
            window.position = data.frame.self.p
            if (window.sampling)
              window.sampling.push(new TextEncoder().encode(e.data).length)
          }
        })
      }
    }
  })
}
async function sample(page) {
  return page.evaluate(async () => {
    const start = performance.now(),
      sizes = (window.sampling = [])
    let frames = 0
    while (performance.now() - start < 2500) {
      await new Promise(requestAnimationFrame)
      frames++
    }
    const seconds = (performance.now() - start) / 1000
    window.sampling = null
    return {
      fps: Math.round(frames / seconds),
      count: sizes.length,
      maxBytes: Math.max(...sizes),
      bytesPerSecond: Math.round(sizes.reduce((a, b) => a + b, 0) / seconds),
    }
  })
}

test('Duel across two live connections, voluntary pause, reload, forfeit and rematch', async ({
  page,
  browser,
}, info) => {
  test.setTimeout(55000)
  const guest = await browser.newPage({
    locale: 'de-DE',
    hasTouch: true,
    viewport: { width: 360, height: 740 },
  })
  const third = await browser.newPage({ locale: 'fr-FR' })
  const errors = []
  const players = [page, guest]
  try {
    await Promise.all(players.map(measure))
    await Promise.all([...players, third].map((p) => start(p, errors)))
    await expect(page.locator('#cooperate')).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await page.tap('#duoModes button:nth-child(4)')
    await page.tap('#duel')
    await expect(page.locator('#duoModes button:nth-child(4)')).toBeHidden()
    await expect(page.locator('#duoModes button:first-child')).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await capture(page, info, 'room')
    await page.tap('#createRoom')
    await expect(page.locator('#shareCode')).toHaveText(/^[A-Z2-9]{6}$/)
    const code = await page.textContent('#shareCode')
    await capture(page, info, 'invite')
    await guest.fill('#roomCode', code)
    await guest.tap('#enterRoom')
    await expect(page.locator('#teamRules')).toContainText('Duel de ratons')
    await expect(guest.locator('#teamRules')).toContainText('Waschbärduell')
    await capture(page, info, 'briefing-host')
    await capture(guest, info, 'briefing-guest')
    await page.tap('#beginHouse')
    await third.fill('#roomCode', code)
    await third.click('#enterRoom')
    await expect(third.locator('#duoStatus')).toContainText('complet')
    await expect(page.locator('#play')).toBeHidden()
    await guest.tap('#beginHouse')
    await expect(page.locator('#myScore')).toContainText('①')
    await expect(guest.locator('#myScore')).toContainText('②')
    await expect(guest.locator('#duelLeft')).toContainText('20')
    const seed = await page.evaluate(() => window.seed)
    await capture(page, info, 'duel-host')
    await capture(guest, info, 'duel-guest')
    const metrics = await Promise.all(players.map(sample))
    for (const [i, p] of players.entries()) {
      await p.tap('#pause')
      await expect(players[1 - i].locator('#ready')).toBeVisible()
      await expect.poll(() => p.evaluate(() => !!window.testPauseMs)).toBe(true)
      metrics[i].pauseMs = Math.round(
        await p.evaluate(() => window.testPauseMs),
      )
      expect(metrics[i].count).toBeGreaterThan(0)
      await p.tap('#ready')
      await expect(p.locator('#lobby')).toBeHidden()
    }
    console.log('Duel sample', JSON.stringify(metrics))
    await page.evaluate(() => {
      window.testLag = 90
      window.testPauseMs = undefined
    })
    await page.keyboard.press('Escape')
    await expect(guest.locator('#ready')).toBeVisible()
    await expect
      .poll(() => page.evaluate(() => window.testPauseMs))
      .toBeGreaterThanOrEqual(85)
    await page.evaluate(() => {
      window.testLag = 0
    })
    await page.tap('#ready')
    await expect(page.locator('#lobby')).toBeHidden()
    const pos = await page.evaluate(() => window.position)
    await page.keyboard.down('ArrowLeft')
    await expect
      .poll(() => page.evaluate(() => window.position))
      .not.toEqual(pos)
    await page.keyboard.up('ArrowLeft')
    await guest.setViewportSize({ width: 740, height: 360 })
    await capture(guest, info, 'duel-landscape')
    await page.tap('#pause')
    await expect(guest.locator('#ready')).toBeVisible()
    // Simulate an old ticket and the next authenticated heartbeat.
    await guest.evaluate(async () => {
      await navigator.serviceWorker.ready
      const now = Date.now.bind(Date)
      Date.now = () => now() + 370000
    })
    await expect
      .poll(() =>
        guest.evaluate(
          () =>
            JSON.parse(sessionStorage.getItem('panique-room-v2'))?.expires >
            Date.now(),
        ),
      )
      .toBe(true)
    await guest.context().setOffline(true)
    await expect(page.locator('#duoStatus')).toContainText('Reconnexion')
    await capture(page, info, 'lost')
    await guest.reload()
    await expect(guest.locator('#duoStatus')).toContainText('Neu verbinden')
    await guest.context().setOffline(false)
    for (const p of players) await expect(p.locator('#ready')).toBeVisible()
    await guest.reload()
    await expect(guest.locator('#ready')).toBeVisible({ timeout: 10000 })
    expect(await guest.evaluate(() => window.seed)).toBe(seed)
    await guest.tap('#ready')
    await expect(page.locator('#lobby')).toBeHidden()
    await page.tap('#pause')
    await page.tap('#quitDuo')
    await expect(page.locator('#duoStatus')).toContainText('ton ami gagne')
    await page.tap('#quitDuo')
    await expect(page.locator('#duoStatus')).toContainText('forfait')
    await expect(guest.locator('#duoTitle')).toContainText('Du gewinnst')
    await capture(page, info, 'forfeit')
    await capture(guest, info, 'forfeit-win')
    await page.tap('#ready')
    await expect(page.locator('#ready')).toBeDisabled()
    await expect(guest.locator('#duoReport')).toBeVisible()
    await guest.tap('#ready')
    await page.tap('#beginHouse')
    await guest.tap('#beginHouse')
    await expect.poll(() => page.evaluate(() => window.seed)).not.toBe(seed)
    await page.tap('#pause')
    await page.tap('#quitDuo')
    await page.tap('#quitDuo')
    await guest.tap('#returnRoom')
    await expect(page.locator('#ready')).toBeHidden()
    await page.tap('#returnRoom')
    for (const p of players) {
      await expect(p.locator('#cooperate')).toHaveAttribute(
        'aria-pressed',
        'true',
      )
      expect(
        await p.evaluate(() => localStorage.getItem('panique-run-v1')),
      ).toBeNull()
    }
    expect(errors).toEqual([])
  } finally {
    await guest.close()
    await third.close()
  }
})

test('translated Duel setup fits phone and tablet in all six languages', async ({
  page,
}, info) => {
  const errors = []
  await start(page, errors)
  for (const [i, lang] of languages.entries()) {
    await page.tap('#quitDuo')
    await page.tap('#language')
    await page.tap('#choices button[value="' + lang + '"]')
    const [width, height] = [
      [768, 1024],
      [1180, 820],
      [360, 740],
      [640, 360],
      [320, 568],
      [568, 320],
    ][i % 6]
    await page.setViewportSize({ width, height })
    await page.tap('#duo')
    await page.tap('#duel')
    setLanguage(lang)
    await expect(page.locator('#duel')).toHaveText(t('duel.title'))
    await expect(page.locator('#duoDetails')).toContainText(
      t('duel.capture', 5, 3),
    )
    await expect(page.locator('#duoModes button:visible')).toHaveCount(4)
    for (const [index, n] of [20, 40, 60, 40].entries()) {
      await page.locator('#duoModes button:visible').nth(index).tap()
      await expect(page.locator('#duoDetails')).toContainText(
        n + ' ' + t('score.coins'),
      )
    }
    expect(
      await page
        .locator('#lobby')
        .evaluate((e) => e.scrollWidth - e.clientWidth),
    ).toBe(0)
    await page.locator('#lobby').evaluate((e) => (e.scrollTop = 0))
    await capture(page, info, 'setup-' + lang)
    await page.tap('#cooperate')
    await expect(page.locator('#duoModes button:visible')).toHaveCount(5)
  }
  expect(errors).toEqual([])
})
