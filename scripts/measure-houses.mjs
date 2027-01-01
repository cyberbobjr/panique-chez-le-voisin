// Usage: node scripts/measure-houses.mjs [directory of another checkout with shared/domain]
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'

const browser = await chromium.launch({ channel: process.env.PW_CHANNEL })
try {
  for (const root of [...process.argv.slice(2), '.']) {
    const file = (name) => pathToFileURL(resolve(root, name))
    const { Game } = await import(file('shared/domain/game.ts'))
    const { encode } = await import(file('frontend/application/snapshot.ts'))
    const { Duo, still } = await import(file('shared/domain/duo.ts'))
    const { version } = JSON.parse(readFileSync(file('package.json')))
    const fixtures = new Game({ difficulty: 3, seed: 31, round: 11 }).calendar ? ['base', 'clean'] : ['base']
    for (const scene of fixtures) {
      const g = new Game({
        difficulty: 3,
        seed: 31,
        round: 11,
        bank: 460,
        previous: [],
        theme: 0,
      })
      g.started = true
      g.ghost = 100
      if (scene === 'clean') {
        const { advanceEvents } = await import(
          file('shared/domain/events.ts')
        )
        Object.assign(g.calendar, {
          serial: 1,
          phase: 'warning',
          left: 0.01,
          duration: 12,
          kind: 'clean',
        })
        advanceEvents([g], 0.01)
      }
      const raw = encode(g)
      const page = await browser.newPage({
        offline: true,
        viewport: { width: 1024, height: 768 },
        locale: 'fr-FR',
      })
      await page.goto(file('Panique.html').href)
      await page.click('#shuffle')
      await page.click('#saveProfile')
      await page.evaluate((s) => localStorage.setItem('panique-run-v1', s), raw)
      await page.reload()
      await page.click('#continue')
      await page.waitForSelector('#pause')
      await page.waitForTimeout(1000)
      const metrics = await page.evaluate(async () => {
        const start = performance.now()
        let frames = 0
        while (performance.now() - start < 3000) {
          await new Promise((resolve) => requestAnimationFrame(resolve))
          frames++
        }
        return {
          fps: Math.round((1000 * frames) / (performance.now() - start)),
        }
      })
      await page.click('#pause')
      const render = await page.locator('#performance').textContent()
      const duo = new Duo(3, g.rules, g)
      duo.players[1].ghost = 100
      const input = [still(), still()]
      const sample = []
      const start = performance.now()
      for (let i = 0; i < 600; i++) {
        duo.tick(1 / 60, input)
        if (i % 6 === 0)
          sample.push(
            Buffer.byteLength(JSON.stringify({ frame: duo.frame(0) })),
          )
      }
      console.log({
        version,
        scene,
        render,
        ...metrics,
        ms600ticksAnd100Frames: Math.round(performance.now() - start),
        bytesPerSecond: Math.round(sample.reduce((a, b) => a + b) / 10),
        owners: g.owners.length,
        dog: !!g.neighborhood.dog,
        mobiles:
          g.mechanisms?.[0].filter((m) => m.kind === 'vacuum').length ?? 0,
      })
      await page.close()
    }
  }
} finally {
  await browser.close()
}
