import { expect, test } from '@playwright/test'
import { Worker } from 'node:worker_threads'
import { resolve } from 'node:path'

const host = 'http://127.0.0.1:8791'
test.use({ channel: process.env.PW_CHANNEL })

// Keep two real, separate clients. Route their WebSockets to a deterministic
// instance of the production Room without putting test controls in the game.
async function clients(browser, run) {
  const worker = new Worker(
    new URL('../fixtures/duel-browser-room.mjs', import.meta.url),
    {
      execArgv: ['--experimental-strip-types'],
    },
  )
  const errors = []
  const pending = new Map()
  const routes = []
  let serial = 0
  function command(name, seat = 0, data) {
    return new Promise((resolve, reject) => {
      const id = ++serial
      pending.set(id, { resolve, reject })
      worker.postMessage({ id, name, seat, data })
    })
  }
  worker.on('error', (error) => {
    errors.push(error.message)
    for (const task of pending.values()) task.reject(error)
    pending.clear()
  })
  worker.on('message', ({ id, error, state, packets }) => {
    const task = pending.get(id)
    pending.delete(id)
    if (error) return task.reject(Error(error))
    packets.forEach((batch, seat) => {
      for (const packet of batch) routes[seat].send(JSON.stringify(packet))
    })
    task.resolve(state)
  })
  const pages = await Promise.all(
    ['fr-FR', 'en-US'].map((locale) =>
      browser.newPage({
        locale,
        viewport: { width: 1024, height: 768 },
        hasTouch: true,
        serviceWorkers: 'block',
      }),
    ),
  )
  try {
    await Promise.all(
      pages.map(async (page, index) => {
        page.on('pageerror', (error) => errors.push(error.message))
        await page.routeWebSocket('**/api/room?*', async (route) => {
          const seat = routes.length
          routes[seat] = route
          route.onMessage((data) => command('input', seat, data))
          await command('open', seat, route.url())
        })
        for (const name of ['player', 'usage'])
          await page.route('**/api/' + name, (route) =>
            route.fulfill({ json: { ok: true } }),
          )
        await page.route('**/api/availability', (route) =>
          route.fulfill({
            json: { available: true, owned: true, suspended: false },
          }),
        )
        await page.addInitScript((index) => {
          if (!localStorage.getItem('panique-collection-v1'))
            localStorage.setItem(
              'panique-collection-v1',
              JSON.stringify({
                coins: 25,
                owned: [0, 3],
                equipped: index ? 0 : 3,
                theme: 0,
                animals: [0, 3],
                animal: index ? 3 : 0,
              }),
            )
        }, index)
        await page.goto(host)
        await page.tap('#shuffle')
        await page.tap('#saveProfile')
        await expect(page.locator('#player')).toBeHidden()
        await page.tap('#closeNews')
      }),
    )
    await run(...pages, command)
    expect(errors).toEqual([])
  } finally {
    await Promise.all(pages.map((page) => page.close()))
    await worker.terminate()
  }
}

async function start(a, b) {
  await a.tap('#beginHouse')
  await expect(a.locator('#beginHouse')).toBeDisabled()
  await expect(b.locator('#beginHouse')).toBeEnabled()
  await b.tap('#beginHouse')
  for (const page of [a, b]) {
    await expect(page.locator('#beginHouse')).toBeHidden()
    await expect(page.locator('#partner')).toBeVisible()
  }
}

async function join(a, b, mode, duel = false) {
  await a.tap('#duo')
  await expect(a.locator('#cooperate')).toHaveAttribute('aria-pressed', 'true')
  if (duel) {
    await a.tap('#duel')
    await expect(a.locator('#duoModes button').nth(3)).toBeHidden()
  }
  await a.locator('#duoModes button').nth(mode).tap()
  await a.tap('#createRoom')
  await expect(a.locator('#shareCode')).toHaveText(/^[A-Z2-9]{6}$/)
  await b.tap('#duo')
  await b.fill('#roomCode', await a.textContent('#shareCode'))
  await b.tap('#enterRoom')
  for (const page of [a, b]) {
    await expect(page.locator('#teamRules')).toBeVisible()
    if (duel) await expect(page.locator('#teamRules')).toContainText('5 s')
  }
  await start(a, b)
}

function snap(page, info, name) {
  const file = name + '.png'
  const path = process.env.DUEL_EVIDENCE
    ? resolve(process.env.DUEL_EVIDENCE, file)
    : info.outputPath(file)
  return page.screenshot({ path })
}

async function wallet(page, coins, receipts) {
  const read = () =>
    page.evaluate(() =>
      JSON.parse(localStorage.getItem('panique-collection-v1')),
    )
  await expect.poll(async () => (await read()).coins).toBe(coins)
  const profile = await read()
  expect(profile.owned).toEqual([0, 3])
  expect(profile.animals).toEqual([0, 3])
  expect(profile.duelReceipts).toEqual(receipts)
}

test('Duel · both captured, return, timeout draw, rematch and contested final coin', async ({
  browser,
}, info) => {
  await clients(browser, async (a, b, command) => {
    await join(a, b, 0, true)
    const starts = (await command('state')).positions
    const first = await command('opening')
    expect(first.scores).toEqual([2, 1])
    await expect(a.locator('#myScore')).toContainText('Toi 2')
    await expect(b.locator('#myScore')).toContainText('You 1')
    await expect(b.locator('#theirScore')).toContainText('① 2')
    await expect(a.locator('#duelLeft')).toContainText('17')
    expect((await command('capture')).captured).toEqual([true, false])
    await expect(a.locator('#duelState')).toHaveText('Retour dans 5 s')
    await expect(a.locator('#action')).toBeHidden()
    await expect(a.locator('#hint')).toBeHidden()
    await snap(a, info, 'capture')
    expect((await command('catch-up')).scores).toEqual([2, 2])
    const both = await command('capture', 1)
    expect(both.captured).toEqual([true, true])
    await expect(b.locator('#duelState')).toHaveText('Back in 5 s')
    await expect(b.locator('#partner')).toContainText('Back in')
    await snap(b, info, 'double-capture')
    const returned = await command('return')
    expect(both.time - returned.time).toBeCloseTo(5)
    expect(returned.captured).toEqual([false, false])
    expect(returned.positions).toEqual(starts)
    await expect(a.locator('#duelState')).toHaveText('Protection 3 s')
    await expect(b.locator('#duelState')).toHaveText('Safe for 3 s')
    for (const page of [a, b])
      await expect(page.locator('#time')).toHaveText('2:55')
    await snap(a, info, 'protection')
    expect((await command('capture')).captured).toEqual([false, false])
    expect((await command('timeout')).result).toEqual({
      winner: null,
      reason: 'timeout',
    })
    await expect(a.locator('#duoTitle')).toHaveText('Égalité !')
    await expect(b.locator('#duoTitle')).toHaveText('It’s a tie!')
    for (const page of [a, b])
      await expect(page.locator('#duoReport strong')).toHaveText(['2', '2'])
    await snap(a, info, 'egalite')
    await command('replay')
    await a.tap('#ready')
    await expect(a.locator('#ready')).toBeDisabled()
    await expect(b.locator('#ready')).toBeEnabled()
    expect((await command('state')).match).toBe(first.match)
    await b.tap('#ready')
    await start(a, b)
    const second = await command('state')
    expect(second.seed).not.toBe(first.seed)
    expect(second.match).not.toBe(first.match)
    expect(second.scores).toEqual([0, 0])
    await command('replay') // A delayed result from the previous match.
    for (const [seat, page] of [a, b].entries())
      await wallet(page, 27, { [first.match + ':' + seat]: 2 })
    const { feathers } = await command('power')
    expect(feathers.filter(Boolean)).toHaveLength(1)
    for (const [seat, page] of [a, b].entries()) {
      await expect(page.locator('#duoReport')).toBeHidden()
      await expect(page.locator('#myScore')).toHaveText(/ 0$/)
      await expect(page.locator('#effects div')).toHaveCount(
        Number(feathers[seat]),
      )
    }
    expect((await command('all-but-one')).scores).toEqual([11, 8])
    await expect(a.locator('#duelLeft')).toHaveText('Reste · 1')
    await expect(a.locator('#time')).toHaveText('2:58')
    const final = await command('last')
    expect(final.result).toEqual({ winner: 0, reason: 'coins' })
    expect(final.scores[0] + final.scores[1]).toBe(20)
    await expect(a.locator('#duoTitle')).toHaveText('Tu as gagné !')
    await expect(b.locator('#duoTitle')).toHaveText('Your friend wins!')
    await command('replay')
    for (const [seat, page] of [a, b].entries()) {
      await expect(page.locator('#duoReport strong')).toHaveText([
        String(final.scores[seat]),
        String(final.scores[1 - seat]),
      ])
      await wallet(page, 27 + final.scores[seat], {
        [first.match + ':' + seat]: 2,
        [second.match + ':' + seat]: final.scores[seat],
      })
      await snap(page, info, seat ? 'defaite' : 'victoire')
    }
    await a.tap('#returnRoom')
    await expect(a.locator('#cooperate')).toBeVisible()
  })
})

test('Cooperation · touch rescue, stairs and keyboard return on separate floors', async ({
  browser,
}, info) => {
  await clients(browser, async (a, b, command) => {
    await join(a, b, 1)
    await command('capture')
    await expect(a.locator('#partner')).toContainText('capturé')
    await expect(b.locator('#action')).toHaveText('Rescue')
    await snap(b, info, 'secours')
    await b.tap('#action')
    await expect(a.locator('#partner')).not.toContainText('capturé')
    await command('stairs', 1)
    await expect(b.locator('#action')).toHaveText('Up')
    await b.tap('#action')
    await expect(a.locator('#partner')).toContainText('Étage 1')
    await expect(b.locator('#floor')).toHaveText('Floor 1')
    await snap(b, info, 'escalier')
    await b.keyboard.press('Space')
    await expect(a.locator('#partner')).toContainText('RDC')
    expect((await command('state')).floors).toEqual([0, 0])
  })
})

test('Challenge · switched host and rescue roles, collect every coin and carry the bank', async ({
  browser,
}, info) => {
  await clients(browser, async (a, b, command) => {
    await join(b, a, 3)
    await command('capture', 1)
    await expect(a.locator('#partner')).toContainText('capturé')
    await expect(b.locator('#action')).toHaveText('Rescue')
    await b.keyboard.press('Space')
    await expect(a.locator('#partner')).not.toContainText('capturé')
    await command('all-but-one')
    for (const page of [a, b])
      await expect(page.locator('#score')).toHaveText('19 / 20')
    await command('last')
    await expect(a.locator('#duoStatus')).toContainText(
      'Toutes les pièces ! · 20',
    )
    await expect(b.locator('#duoStatus')).toContainText('All coins! · 20')
    await snap(a, info, 'defi')
    await a.tap('#ready')
    await start(b, a)
    const next = await command('state')
    expect(next.round).toBe(2)
    expect(next.bank).toBe(20)
    expect(next.scores).toEqual([0, 0])
  })
})
