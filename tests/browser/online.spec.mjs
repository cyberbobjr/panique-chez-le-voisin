import { chromium, test, expect } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import { resolve, extname } from 'node:path'
import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import manifest from '../../package.json' with { type: 'json' }

const url = 'http://127.0.0.1:8791'
async function localProfile(page) {
  if (!page.url().startsWith('file:'))
    await page.route('**/api/player', (r) => r.fulfill({ json: { ok: true } }))
  await page.click('#shuffle')
  await page.click('#saveProfile')
  await expect(page.locator('#player')).toBeHidden()
}
async function manual(page, alias) {
  const [first, second, digits] = alias.split('-')
  await page.tap('#manual')
  for (const word of [first, second])
    await page.locator('#partChoices button').filter({ hasText: word }).tap()
  for (const key of digits)
    await page.locator('#partChoices button').filter({ hasText: key }).tap()
  await page.tap('#partChoices button:last-child')
}
test.use({
  channel: process.env.PW_CHANNEL,
  baseURL: url,
  locale: 'fr-FR',
  hasTouch: true,
  viewport: { width: 1024, height: 768 },
})
test('pilotage, profil, jeu, reprise et PWA sans réseau', async ({
  page,
  context,
  request,
}, testInfo) => {
  test.setTimeout(65000)
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  const snap = (name) =>
    page.screenshot({
      path: testInfo.outputPath(name + '.png'),
      fullPage: true,
    })
  const read = async () => (await request.get('/pilotage/data')).json()
  const original = await read()
  const token = crypto.randomUUID().replaceAll('-', '').repeat(2)
  const alt = { Authorization: 'Bearer ' + token, Origin: url }
  const picked = { alias: 'Gecko-Menthe-72', avatar: 3 }
  const api = '/api/player'
  const publish = async () => request.put(api, { headers: alt, data: picked })
  const send = async (data) =>
    request.put('/pilotage/data', { data, headers: { Origin: url } })
  try {
    await page.goto('/pilotage/')
    await expect(page.locator('#content')).toBeVisible()
    await expect(page.locator('#cloudflare a')).toHaveCount(3)
    await expect(page.locator('#cloudflare a').first()).toHaveAttribute(
      'href',
      /promptima\.app\/analytics\/traffic\?host=raton\.promptima\.app$/,
    )
    await expect(page.locator('#cloudflare a').last()).toHaveAttribute(
      'href',
      /workers\/d1\/databases\/[\da-f-]+\/metrics$/,
    )
    await page.click('#default')
    await page.fill('#speed', '120')
    const hard = page.locator('#balance tbody tr').nth(2).locator('input')
    await hard.nth(0).fill('2')
    await hard.nth(1).fill('150')
    await hard.nth(2).fill('125')
    await page.locator('.stage').first().locator('input').nth(1).fill('8')
    await page.locator('.stage').first().locator('input').last().fill('95')
    await page.click('#add')
    await page.locator('.stage').last().locator('input').nth(1).fill('6')
    page.on('dialog', (d) => d.accept())
    await page.click('#save')
    await expect(page.locator('#status')).toContainText(
      '#' + (original.revision + 1),
    )
    expect((await send(original)).status()).toBe(409)
    expect((await read()).rules.modes[2]).toEqual({
      owners: 2,
      seconds: 150,
      chasePercent: 125,
    })
    await snap('pilotage')
    await page.goto('/')
    await page.waitForFunction(
      () =>
        navigator.serviceWorker.controller &&
        localStorage.getItem('panique-rules-v1'),
      null,
      { timeout: 15000 },
    )
    await expect(page.locator('#player')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.locator('#player')).toBeVisible()
    await expect(page.locator('.profilePanel select')).toHaveCount(0)
    await snap('intro')
    await manual(page, picked.alias)
    await page.tap('#avatars button:nth-child(2)')
    await expect(page.locator('#checkAlias,#keep,#publish')).toHaveCount(0)
    await expect(page.locator('#identityStatus')).toContainText(
      'disponible pour toi',
    )
    await page.tap('#saveProfile')
    await expect(page.locator('#player')).toBeHidden()
    expect((await publish()).status()).toBe(409)
    await page.reload()
    await expect(page.locator('#player')).toBeHidden()
    await expect(page.locator('#identity span')).toHaveText(picked.alias)
    await snap('menu')
    await page.tap('#identity')
    await snap('profil')
    await page.tap('#dismissPlayer')
    await page.tap('#language')
    await page.tap('#choices [value=en]')
    await page.tap('#identity')
    await expect(page.locator('#alias')).toHaveText(picked.alias)
    await expect(page.locator('#saveProfile')).toHaveText('OK')
    await page.tap('#forget')
    await page.tap('#confirmDelete')
    await expect(page.locator('#identityStatus')).toHaveText('Profile deleted.')
    expect((await publish()).status()).toBe(200)
    await manual(page, picked.alias)
    await expect(page.locator('#identityStatus')).toHaveText('Nickname taken.')
    await expect(page.locator('#saveProfile')).toBeDisabled()
    await expect(page.locator('#player')).toBeVisible()
    await context.setOffline(true)
    await page.reload()
    await page.setViewportSize({ width: 390, height: 844 })
    await page.tap('#shuffle')
    await page.tap('#saveProfile')
    await expect(page.locator('#player')).toBeHidden()
    await expect(page.locator('#identity span')).toBeVisible()
    await page.tap('#modes button:nth-child(3)')
    await expect(page.locator('#details')).toContainText('2:30')
    await page.tap('#modes button:nth-child(4)')
    await expect(page.locator('#details')).toContainText('95')
    await snap('portrait')
    await page.tap('#identity')
    await expect(page.locator('#identityStatus')).toContainText('later')
    await snap('profil-mobile')
    await page.tap('#saveProfile')
    await expect(page.locator('#player')).toBeHidden()
    await page.tap('#go')
    await page.tap('#beginHouse')
    await expect(page.locator('#time')).toContainText('1:')
    expect(
      await page
        .locator('#view canvas')
        .evaluate((c) => c.getContext('webgl2')?.getError() ?? 0),
    ).toBe(0)
    await page.keyboard.down('ArrowLeft')
    await page.waitForTimeout(300)
    await page.keyboard.up('ArrowLeft')
    await page.keyboard.press('Escape')
    const save = () =>
      page.evaluate(
        () => JSON.parse(localStorage.getItem('panique-run-v1')).game,
      )
    const game = await save()
    expect(game.owners.length).toBe(8)
    expect(game.rules.chasePercent).toBe(120)
    expect(game.p.x).toBeLessThan(13.5)
    await page.reload()
    await page.setViewportSize({ width: 844, height: 390 })
    await snap('paysage')
    await page.tap('#continue')
    await expect(page.locator('#play')).toBeVisible()
    await page.tap('#pause')
    expect((await save()).seed).toBe(game.seed)
    await context.setOffline(false)
    await page.click('#home')
    await page.waitForFunction(
      () => JSON.parse(localStorage.getItem('panique-alias-v1')).published,
    )
    await page.click('#go')
    await page.click('#new')
    await page.click('#beginHouse')
    await expect
      .poll(async () =>
        (await read()).stats.some((s) => s.mode === 3 && s.event === 'start'),
      )
      .toBe(true)
    expect(errors).toEqual([])
  } finally {
    await context.setOffline(false)
    const mine = await page.evaluate(
      () => JSON.parse(localStorage.getItem('panique-alias-v1'))?.token,
    )
    if (mine)
      await request.delete(api, {
        headers: { Origin: url, Authorization: 'Bearer ' + mine },
        data: {},
      })
    await request.delete(api, { headers: alt, data: {} })
    const current = await read()
    if (current.revision === original.revision + 1)
      await send({ rules: original.rules, revision: current.revision })
  }
})
test('version autonome sans API', async ({ page }) => {
  const external = []
  page.on('request', (r) => {
    if (r.url().startsWith('http')) external.push(r.url())
  })
  await page.goto(pathToFileURL(resolve('Panique.html')).href)
  await localProfile(page)
  await page.click('#go')
  await page.click('#beginHouse')
  await expect(page.locator('#play')).toBeVisible()
  expect(external).toEqual([])
})
test('salon privé avec deux navigateurs et refus du troisième', async ({
  browser,
  page,
}, testInfo) => {
  const second = await browser.newPage({ locale: 'fr-FR' }),
    third = await browser.newPage({ locale: 'fr-FR' })
  const errors = []
  for (const p of [page, second, third]) {
    p.on('pageerror', (e) => errors.push(String(e)))
    p.on('console', (m) => {
      if (m.type() === 'error') console.log(m.text().split('?')[0])
    })
  }
  try {
    await page.addInitScript(() => {
      window.WebSocket = class extends WebSocket {
        constructor(...args) {
          super(...args)
          window.testSocket = this
        }
      }
    })
    await page.goto('/')
    await localProfile(page)
    await page.tap('#duo')
    await page.tap('#duoModes button:nth-child(4)')
    await page.tap('#createRoom')
    await expect(page.locator('#shareCode')).toHaveText(/^[A-Z2-9]{6}$/)
    const code = await page.textContent('#shareCode')
    await expect(page.locator('#qr')).toBeVisible()
    await page.screenshot({ path: testInfo.outputPath('qr.png') })
    const link = url + '/#duo=' + code
    const qr = await page.locator('#qr').evaluate((c) => c.toDataURL())
    await second.goto(url)
    await localProfile(second)
    await second.evaluate(async (data) => {
      const img = new Image()
      img.src = data
      await img.decode()
      navigator.mediaDevices.getUserMedia = async () => {
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = 600
        const ctx = canvas.getContext('2d')
        setInterval(() => {
          ctx.fillStyle = '#fff'
          ctx.fillRect(0, 0, 600, 600)
          ctx.drawImage(img, 180, 180)
        }, 60)
        return canvas.captureStream(15)
      }
    }, qr)
    await second.click('#duo')
    await second.click('#scanRoom')
    await page.tap('#beginHouse')
    await expect(page.locator('#beginHouse')).toBeDisabled()
    await expect(page.locator('#play')).toBeHidden()
    await second.click('#beginHouse')
    await expect(second.locator('#partner')).toContainText('①')
    await expect(page.locator('#partner')).toContainText('②')
    await page.tap('#pause')
    await expect(second.locator('#ready')).toBeVisible()
    await third.goto(link)
    await localProfile(third)
    await expect(third.locator('#roomCode')).toHaveValue(code)
    await third.fill('#roomCode', code)
    await third.click('#enterRoom')
    await expect(third.locator('#duoStatus')).toContainText('complet')
    await second.click('#ready')
    await expect(page.locator('#lobby')).toBeHidden()
    await page.evaluate(() => window.testSocket.close(4001))
    await expect(second.locator('#duoStatus')).toContainText('Reconnexion')
    await expect(second.locator('#lobby')).toBeHidden({ timeout: 8000 })
    await second.keyboard.down('ArrowLeft')
    await second.waitForTimeout(600)
    await second.keyboard.up('ArrowLeft')
    await page.screenshot({ path: testInfo.outputPath('duo.png') })
    await second.click('#pause')
    await page.click('#quitDuo')
    await expect(second.locator('#duoStatus')).toHaveText('Salon fermé.')
    expect(
      await page.evaluate(() => localStorage.getItem('panique-run-v1')),
    ).toBeNull()
    expect(errors).toEqual([])
  } finally {
    await second.close()
    await third.close()
  }
})

test('réservation simultanée, changement de pseudo et suppression', async ({
  request,
}) => {
  const players = [1, 2].map(() => ({
    Authorization:
      'Bearer ' + crypto.randomUUID().replaceAll('-', '').repeat(2),
    Origin: url,
  }))
  const reserve = (headers, alias) =>
    request.put('/api/player', { headers, data: { avatar: 0, alias } })
  const alias = 'Raton-Coco-88'
  try {
    const responses = await Promise.all(
      players.map((headers) => reserve(headers, alias)),
    )
    expect(responses.map((r) => r.status()).sort()).toEqual([200, 409])
    const winner = responses.findIndex((r) => r.ok())
    expect((await reserve(players[winner], 'Panda-Coco-88')).status()).toBe(200)
    expect((await reserve(players[1 - winner], alias)).status()).toBe(200)
  } finally {
    await Promise.all(
      players.map((headers) =>
        request.delete('/api/player', { headers, data: {} }),
      ),
    )
  }
})

test('salon simple rejoint par saisie du code, six langues, clavier et tactile', async ({
  browser,
  page,
}) => {
  const guest = await browser.newPage({ locale: 'fr-FR' })
  try {
    await page.goto('/')
    await localProfile(page)
    for (const lang of ['en', 'de', 'pt', 'it', 'es', 'fr']) {
      await page.tap('#language')
      await page.tap('#choices [value=' + lang + ']')
      await page.tap('#duo')
      if (lang !== 'fr')
        await expect(page.locator('.rescue')).not.toContainText(
          'Pièces en commun',
        )
      await page.tap('#quitDuo')
    }
    await page.tap('#duo')
    await page.tap('#duoModes button:nth-child(2)')
    await page.tap('#createRoom')
    await expect(page.locator('#shareCode')).toHaveText(/^[A-Z2-9]{6}$/)
    await guest.goto(url)
    await localProfile(guest)
    await guest.click('#duo')
    await guest.fill(
      '#roomCode',
      (await page.textContent('#shareCode')).toLowerCase(),
    )
    await guest.keyboard.press('Enter')
    await page.click('#beginHouse')
    await guest.click('#beginHouse')
    await expect(guest.locator('#partner')).toBeVisible()
    await expect(page.locator('#score')).toContainText('40')
    await page.tap('#pause')
    await page.tap('#quitDuo')
  } finally {
    await guest.close()
  }
})

test('fiche par pseudo, réservation, statistiques, suspension et suppression', async ({
  page,
  request,
}, testInfo) => {
  test.setTimeout(80000)
  const host = process.env.TEST_D1 === 'yes' ? 'http://127.0.0.1:8793' : url
  const endpoint = host + '/pilotage/data?view=players'
  const read = async (q) =>
    (await request.get(endpoint + '&q=' + encodeURIComponent(q))).json()
  const total = async () =>
    (await (await request.get(host + '/pilotage/data')).json()).stats
      .filter((r) => r.mode === 6 && r.event === 'win')
      .reduce((n, r) => n + r.total, 0)
  let headers
  try {
    await page.goto(host)
    await page.tap('#shuffle')
    await expect(page.locator('#identityStatus')).toContainText(
      'disponible pour toi',
    )
    const alias = await page.textContent('#alias')
    await page.tap('#saveProfile')
    await expect(page.locator('#player')).toBeHidden({ timeout: 15000 })
    const token = await page.evaluate(
      () => JSON.parse(localStorage.getItem('panique-alias-v1')).token,
    )
    headers = { Origin: host, Authorization: 'Bearer ' + token }
    const send = async () =>
      request.post(host + '/api/usage', {
        headers,
        data: { mode: 6, event: 'win', guest: true },
      })
    await page.tap('#go')
    await page.tap('#beginHouse')
    await expect
      .poll(async () =>
        (await read(alias)).stats.some(
          (x) => x.event === 'start' && x.total === 1,
        ),
      )
      .toBe(true)
    await page.tap('#pause')
    const previous = await total()
    expect((await send()).ok()).toBe(true)
    expect(await total()).toBe(previous)
    const data = await read(alias)
    expect(data.total).toBe(1)
    expect(JSON.stringify(data)).not.toContain('proof')
    expect(data.stats.find((x) => x.event === 'win').total).toBe(1)
    const id = data.profiles[0].id
    expect(
      (
        await request.post(endpoint, {
          headers: { Origin: host },
          data: {
            id,
            alias:
              alias === 'Panda-Azur-42' ? 'Koala-Miel-99' : 'Panda-Azur-42',
            action: 'delete',
          },
        })
      ).status(),
    ).toBe(409)
    await page.goto(host + '/pilotage/')
    await page.click('#playersTab')
    await page.fill('#query', alias.toLowerCase())
    await page.click('#lookup button')
    const row = page.locator('#playerRows details').filter({ hasText: alias })
    await expect(row).toContainText('Victoires 1')
    await row.locator('summary').click()
    await expect(
      row.locator('tbody tr').nth(6).locator('td').nth(3),
    ).toHaveText('1')
    await page.screenshot({
      path: testInfo.outputPath('pseudos.png'),
      fullPage: true,
    })
    const act = async (text) => {
      await row.getByRole('button', { name: text }).click()
      await expect(page.locator('#question')).toContainText(alias)
      await page.click('#yes')
    }
    await act('Suspendre')
    await expect(row.locator('summary')).toContainText('Suspendu')
    expect(
      (
        await request.put(host + '/api/player', {
          headers,
          data: { alias, avatar: 3 },
        })
      ).status(),
    ).toBe(409)
    await send()
    expect((await read(alias)).stats.find((x) => x.event === 'win').total).toBe(
      1,
    )
    await row.locator('summary').click()
    await act('Rétablir')
    await expect(row.locator('summary')).toContainText('Actif')
    await send()
    expect((await read(alias)).stats.find((x) => x.event === 'win').total).toBe(
      2,
    )
    await row.locator('summary').click()
    await act('Supprimer')
    await expect(page.locator('#playerStatus')).toContainText('Aucun pseudo')
    expect((await read(alias)).total).toBe(0)
    await page.goto(host)
    await expect(page.locator('#identityStatus')).toContainText('Confirme')
    await page.tap('#saveProfile')
    await expect(page.locator('#player')).toBeHidden()
    await page.reload()
    await expect(page.locator('#continue')).toBeVisible()
    await expect(page.locator('#player')).toBeHidden()
  } finally {
    if (headers)
      await request.delete(host + '/api/player', { headers, data: {} })
  }
})

test('modales au clavier et au toucher, langues, tirage déjà pris', async ({
  page,
}, testInfo) => {
  let n = 0
  await page.route('**/api/availability', (r) =>
    r.fulfill({ json: { available: ++n > 1 } }),
  )
  await page.route('**/api/player', (r) => r.fulfill({ json: { ok: true } }))
  await page.goto('/')
  await page.setViewportSize({ width: 768, height: 1024 })
  for (const lang of ['en', 'de', 'pt', 'it', 'es', 'fr']) {
    await page.tap('#playerLanguage')
    await page.tap('#choices [value=' + lang + ']')
    if (lang !== 'fr')
      await expect(page.locator('#manual')).not.toContainText('Je choisis')
  }
  await page.tap('#shuffle')
  await expect(page.locator('#identityStatus')).toContainText(
    'disponible pour toi',
  )
  expect(n).toBe(2)
  const draft = await page.textContent('#alias')
  await page.tap('#manual')
  await page.screenshot({ path: testInfo.outputPath('animaux.png') })
  await page.tap('#partChoices button:nth-child(5)')
  await page.tap('#backPart')
  await page.tap('#cancelPart')
  expect(await page.textContent('#alias')).toBe(draft)
  await page.locator('#manual').press('Enter')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Enter')
  await page.keyboard.press('0')
  await page.keyboard.press('7')
  await page.keyboard.press('Enter')
  await expect(page.locator('#alias')).toHaveText('Raton-Azur-07')
  await page.tap('#saveProfile')
  await expect(page.locator('#player')).toBeHidden()
  await page.reload()
  await page.tap('#identity')
  await expect(page.locator('#alias')).toHaveText('Raton-Azur-07')
})

test('un seul OK, renommage, conflit tardif et pseudo complet sur petits écrans', async ({
  page,
}, info) => {
  let writes = 0
  await page.route('**/api/availability', (r) =>
    r.fulfill({ json: { available: true, owned: true } }),
  )
  await page.route('**/api/player', (r) =>
    r.fulfill({ status: ++writes === 1 ? 409 : 200, json: { ok: true } }),
  )
  await page.goto('/')
  await manual(page, 'Manchot-Framboise-99')
  await page.tap('#saveProfile')
  await expect(page.locator('#identityStatus')).toContainText('déjà pris')
  await expect(page.locator('#saveProfile')).toBeDisabled()
  await manual(page, 'Manchot-Mandarine-00')
  await page.tap('#saveProfile')
  await expect(page.locator('#identity span')).toHaveText(
    'Manchot-Mandarine-00',
  )
  for (const [width, height] of [
    [768, 1024],
    [320, 568],
    [844, 390],
    [568, 320],
    [1024, 768],
  ]) {
    await page.setViewportSize({ width, height })
    const badge = page.locator('#identity')
    await expect(badge).toBeInViewport({ ratio: 1 })
    expect(
      await badge.evaluate((e) => {
        const a = e.getBoundingClientRect()
        return (
          ['#preferences', '#go', '#tools', '#modes', 'h1'].every((s) => {
            const b = document.querySelector(s).getBoundingClientRect()
            return (
              b.right <= a.left ||
              b.left >= a.right ||
              b.bottom <= a.top ||
              b.top >= a.bottom
            )
          }) && e.scrollWidth <= e.clientWidth
        )
      }),
    ).toBe(true)
    await page.screenshot({ path: info.outputPath('pseudo-' + width + '.png') })
  }
  await page.tap('#identity')
  await page.tap('#shuffle')
  const alias = await page.textContent('#alias')
  await page.tap('#saveProfile')
  await expect(page.locator('#player')).toBeHidden()
  await expect(page.locator('#identity span')).toHaveText(alias)
  expect(writes).toBe(3)
})

test('tablette hors ligne une semaine, redémarrage complet, reprise et collision au retour du réseau', async ({}, info) => {
  test.setTimeout(50000)
  const profileDir = info.outputPath('temporary-chrome')
  const launch = (offline) =>
    chromium.launchPersistentContext(profileDir, {
      offline,
      channel: process.env.PW_CHANNEL,
      locale: 'fr-FR',
      hasTouch: true,
      viewport: { width: 768, height: 1024 },
    })
  let session = await launch(false)
  try {
    const first = await session.newPage()
    await first.goto(url)
    await first.waitForFunction(
      () =>
        navigator.serviceWorker.controller &&
        localStorage.getItem('panique-rules-v1'),
    )
    await session.setOffline(true)
    await manual(first, 'Raton-Miel-08')
    await first.tap('#avatars button:nth-child(3)')
    await first.tap('#saveProfile')
    await expect(first.locator('#identity span')).toHaveText('Raton-Miel-08')
    await expect(first.locator('#duo')).toBeHidden()
    await first.tap('#go')
    await first.tap('#beginHouse')
    await first.tap('#pause')
    const seed = await first.evaluate(
      () => JSON.parse(localStorage.getItem('panique-run-v1')).game.seed,
    )
    await session.close()
    session = await launch(true)
    const p = await session.newPage()
    await p.clock.setFixedTime(new Date(Date.now() + 7 * 86400000))
    await p.goto(url)
    await expect(p.locator('#player')).toBeHidden()
    await expect(p.locator('#identity span')).toHaveText('Raton-Miel-08')
    const read = () =>
      p.evaluate(() => JSON.parse(localStorage.getItem('panique-alias-v1')))
    expect((await read()).local.avatar).toBe(5)
    expect((await read()).pending).toBe(true)
    await p.tap('#continue')
    await p.tap('#pause')
    expect(
      await p.evaluate(
        () => JSON.parse(localStorage.getItem('panique-run-v1')).game.seed,
      ),
    ).toBe(seed)
    await p.tap('#home')
    let writes = 0
    await p.route('**/api/availability', (r) =>
      r.fulfill({
        json: {
          available: r.request().postDataJSON().alias !== 'Raton-Miel-08',
        },
      }),
    )
    await p.route('**/api/player', (r) => {
      writes++
      return r.fulfill({ json: { ok: true } })
    })
    await session.setOffline(false)
    await expect(p.locator('#identityStatus')).toContainText('déjà pris')
    await expect(p.locator('#saveProfile')).toBeDisabled()
    expect(writes).toBe(0)
    await p.tap('#shuffle')
    await p.tap('#saveProfile')
    await expect(p.locator('#player')).toBeHidden()
    expect(writes).toBe(1)
    expect((await read()).published.avatar).toBe(5)
    await expect(p.locator('#continue')).toBeVisible()
    await expect(p.locator('#duo')).toBeVisible()
  } finally {
    await session.close()
  }
})

test('404 légère hors jeu, API absente et navigation vers le menu', async ({
  page,
  request,
}) => {
  for (const path of [
    '/page-inconnue',
    '/api/page-inconnue',
    '/assets/inconnu.txt',
  ]) {
    const response = await request.get(path)
    expect(response.status()).toBe(404)
    expect((await response.body()).length).toBeLessThan(2048)
  }
  await page.goto('/page-inconnue')
  await expect(page.locator('a')).toHaveText('Jouer')
  await page.click('a')
  await expect(page.locator('#player')).toBeVisible()
})

test('réglages Difficile appliqués dans un vrai salon local sans toucher les autres modes', async ({
  browser,
  page,
  request,
}) => {
  const guest = await browser.newPage({ locale: 'fr-FR' })
  const read = async () => (await request.get('/pilotage/data')).json()
  const previous = await read()
  const levels = [0, 1, 2].map((i) => ({
    owners: i === 2 ? 2 : 1,
    seconds: i === 2 ? 150 : 180,
    chasePercent: i === 2 ? 125 : 100,
  }))
  const save = (revision, rules) =>
    request.put('/pilotage/data', {
      data: { revision, rules },
      headers: { Origin: url },
    })
  try {
    expect(
      (
        await save(previous.revision, { ...previous.rules, modes: levels })
      ).ok(),
    ).toBe(true)
    await page.goto('/')
    await localProfile(page)
    await guest.goto(url)
    await localProfile(guest)
    await page.tap('#duo')
    await page.tap('#duoModes button:nth-child(3)')
    await page.tap('#createRoom')
    await expect(page.locator('#shareCode')).toHaveText(/^[A-Z2-9]{6}$/)
    await guest.click('#duo')
    const room = await page.textContent('#shareCode')
    // Old builds only allocate one owner in a simple room.
    expect(
      await guest.evaluate(
        (code) =>
          new Promise((resolve) => {
            const ws = new WebSocket(
              'ws://' + location.host + '/api/room?room=' + code,
              ['raton', 'a'.repeat(32)],
            )
            ws.onerror = () => resolve('unavailable')
            ws.onopen = () => {
              ws.close()
              resolve('joined')
            }
          }),
        room,
      ),
    ).toBe('unavailable')
    await guest.fill('#roomCode', room)
    await guest.click('#enterRoom')
    await page.click('#beginHouse')
    await guest.click('#beginHouse')
    for (const client of [guest, page]) {
      await expect(client.locator('#partner')).toBeVisible()
      await expect(client.locator('#time')).toHaveText(/2:(30|2[0-9])/)
    }
    await page.click('#pause')
    await page.click('#quitDuo')
  } finally {
    await guest.close()
    const current = await read()
    if (current.revision === previous.revision + 1)
      await save(current.revision, previous.rules)
  }
})

test('nouvelle version PWA proposée au menu puis appliquée au toucher hors ligne', async ({
  page,
  context,
}, info) => {
  let next = false,
    mixed = false
  const release = '99.8.7'
  const types = {
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.html': 'text/html',
    '.png': 'image/png',
    '.webmanifest': 'application/manifest+json',
    '.mp3': 'audio/mpeg',
  }
  const server = createServer((req, res) => {
    const path = req.url === '/' ? '/index.html' : req.url
    if (
      !/^\/(assets\/[\w.-]+\.(js|css|mp3)|sw\.js|manifest\.webmanifest|index\.html|raton-(192|512)\.png)$/.test(
        path,
      )
    ) {
      res.writeHead(404).end()
      return
    }
    let body = readFileSync('dist' + path)
    if (mixed && path === '/index.html')
      body = body.toString().replace('/assets/index-', '/assets/old-')
    if (next && path.endsWith('.js'))
      body = body
        .toString()
        .replace(manifest.version, release)
        .replace('panique-static-', 'panique-static-test-')
    res
      .writeHead(200, {
        'content-type': types[extname(path)],
        'cache-control': 'no-store',
      })
      .end(body)
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  try {
    await page.goto('http://127.0.0.1:' + server.address().port)
    await localProfile(page)
    await page.waitForFunction(() => !!navigator.serviceWorker.controller)
    const button = page.locator('#version')
    await expect(button).toBeDisabled()
    await expect(button).toHaveText('v' + manifest.version)
    const alias = await page.textContent('#identity span')
    await page.tap('#go')
    await page.tap('#beginHouse')
    next = mixed = true
    await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.ready
      const rejected = new Promise((resolve) => {
        registration.addEventListener(
          'updatefound',
          () => {
            const worker = registration.installing
            worker.addEventListener('statechange', () => {
              if (worker.state === 'redundant') resolve()
            })
          },
          { once: true },
        )
      })
      await registration.update()
      await rejected
    })
    await expect(button).toBeDisabled()
    expect(await page.evaluate(async () => (await caches.keys()).length)).toBe(
      1,
    )
    mixed = false
    await context.setOffline(true)
    await context.setOffline(false)
    await expect(button).toHaveText('↻ v' + release)
    await expect(button).toBeHidden()
    await expect(page.locator('#play')).toBeVisible()
    await page.tap('#pause')
    await page.tap('#home')
    await expect(button).toHaveAccessibleName('Rafraîchir · v' + release)
    for (const [width, height] of [
      [1024, 768],
      [768, 1024],
      [360, 740],
      [740, 360],
    ]) {
      await page.setViewportSize({ width, height })
      await expect(button).toBeInViewport({ ratio: 1 })
      await button.tap({ trial: true })
      await page.screenshot({ path: info.outputPath('maj-' + width + '.png') })
    }
    await context.setOffline(true)
    await Promise.all([page.waitForEvent('load'), button.tap()])
    await expect(button).toHaveText('v' + release)
    expect(await page.evaluate(async () => Promise.all(
      [...document.querySelectorAll('audio')].map(async el => (await fetch(el.src)).ok),
    ))).toEqual([true, true, true])
    await expect(page.locator('#whatsNew')).toBeVisible()
    await expect(page.locator('#releaseNumber')).toHaveText('v' + release)
    await page.tap('#closeNews')
    await expect(button).toBeDisabled()
    await expect(page.locator('#identity span')).toHaveText(alias)
    await page.tap('#continue')
    await expect(page.locator('#play')).toBeVisible()
  } finally {
    server.close()
    server.closeAllConnections()
  }
})

test('duo : coupures répétées, pause volontaire, liaison silencieuse et abandon', async ({
  browser,
  page,
  context,
}, info) => {
  test.setTimeout(46000)
  const guest = await browser.newPage({ locale: 'fr-FR' })
  const errors = []
  for (const p of [page, guest])
    p.on('pageerror', (e) => errors.push(String(e)))
  try {
    await page.addInitScript(() => {
      window.seeds = []
      window.connections = 0
      window.WebSocket = class extends WebSocket {
        constructor(...args) {
          super(...args)
          const attempt = ++window.connections
          const transmit = this.send.bind(this)
          this.send = (data) => {
            if (window.noUplink !== attempt) transmit(data)
          }
          this.addEventListener('close', (e) => {
            if (e.reason === 'timeout') window.serverTimeout = true
          })
          this.addEventListener('message', (e) => {
            if (window.silence === attempt) return e.stopImmediatePropagation()
            const data = JSON.parse(e.data)
            if (data.frame) window.seeds.push(data.frame.seed)
          })
        }
      }
    })
    await page.goto('/')
    await localProfile(page)
    await page.tap('#duo')
    await page.tap('#createRoom')
    await expect(page.locator('#shareCode')).toHaveText(/^[A-Z2-9]{6}$/)
    const code = await page.textContent('#shareCode')
    await context.setOffline(true)
    await expect(page.locator('#duoStatus')).toContainText('Reconnexion')
    await context.setOffline(false)
    await expect(page.locator('#duoStatus')).toContainText('attente')
    await expect(page.locator('#shareCode')).toHaveText(code)
    await guest.goto(url)
    await localProfile(guest)
    await guest.click('#duo')
    await guest.fill('#roomCode', code)
    await guest.click('#enterRoom')
    await page.click('#beginHouse')
    await guest.click('#beginHouse')
    for (const p of [page, guest])
      await expect(p.locator('#partner')).toBeVisible()
    await context.setOffline(true)
    for (const p of [page, guest])
      await expect(p.locator('#duoStatus')).toContainText('Reconnexion')
    await page.screenshot({ path: info.outputPath('reconnexion.png') })
    await guest.waitForTimeout(300)
    const clock = await guest.textContent('#time')
    await guest.waitForTimeout(1600)
    await expect(guest.locator('#time')).toHaveText(clock)
    await context.setOffline(false)
    for (const p of [page, guest])
      await expect(p.locator('#lobby')).toBeHidden()
    await guest.click('#pause')
    await expect(page.locator('#ready')).toBeVisible()
    await context.setOffline(true)
    await expect(guest.locator('#duoStatus')).toContainText('Reconnexion')
    await context.setOffline(false)
    for (const p of [page, guest])
      await expect(p.locator('#ready')).toBeVisible()
    await page.tap('#ready')
    await expect(guest.locator('#lobby')).toBeHidden()
    await page.evaluate(() => (window.silence = window.connections))
    await expect(guest.locator('#lobby')).toBeVisible({ timeout: 12500 })
    await expect(guest.locator('#duoStatus')).toContainText('Reconnexion', {
      timeout: 12500,
    })
    for (const p of [page, guest])
      await expect(p.locator('#lobby')).toBeHidden({ timeout: 8000 })
    await page.evaluate(() => (window.noUplink = window.connections))
    await expect(guest.locator('#lobby')).toBeVisible({ timeout: 12500 })
    await expect(guest.locator('#duoStatus')).toContainText('Reconnexion', {
      timeout: 12500,
    })
    for (const p of [page, guest])
      await expect(p.locator('#lobby')).toBeHidden({ timeout: 8000 })
    expect(await page.evaluate(() => window.serverTimeout)).toBe(true)
    expect(await page.evaluate(() => new Set(window.seeds).size)).toBe(1)
    await context.setOffline(true)
    await expect(page.locator('#duoStatus')).toContainText('Reconnexion')
    await page.tap('#quitDuo')
    const count = await page.evaluate(() => window.connections)
    await context.setOffline(false)
    await page.waitForTimeout(1500)
    expect(await page.evaluate(() => window.connections)).toBe(count)
    await expect(page.locator('#go')).toBeVisible()
    expect(errors).toEqual([])
  } finally {
    await guest.close()
  }
})

test('un salon expiré libère les deux joueurs après une minute de coupure', async ({
  page,
  context,
  browser,
}) => {
  test.setTimeout(85000)
  const guest = await browser.newPage({ locale: 'fr-FR' })
  try {
    await page.goto('/')
    await localProfile(page)
    await guest.goto(url)
    await localProfile(guest)
    await page.tap('#duo')
    await page.tap('#createRoom')
    await expect(page.locator('#shareCode')).toHaveText(/^[A-Z2-9]{6}$/)
    await guest.click('#duo')
    await guest.fill('#roomCode', await page.textContent('#shareCode'))
    await guest.click('#enterRoom')
    await page.click('#beginHouse')
    await guest.click('#beginHouse')
    await expect(page.locator('#partner')).toBeVisible()
    await context.setOffline(true)
    await expect(page.locator('#duoStatus')).toContainText('Reconnexion')
    // A silent socket can survive until the room's seven-second heartbeat timeout.
    await expect(guest.locator('#duoStatus')).toContainText('Reconnexion', {
      timeout: 9000,
    })
    for (const p of [guest, page]) {
      await expect(p.locator('#duoStatus')).toHaveText('Salon fermé.', {
        timeout: 68000,
      })
      await expect(p.locator('#invite')).toBeVisible()
    }
    await context.setOffline(false)
    await page.tap('#quitDuo')
    await expect(page.locator('#go')).toBeVisible()
  } finally {
    await guest.close()
  }
})
