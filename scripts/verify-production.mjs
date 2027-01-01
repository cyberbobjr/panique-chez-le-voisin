import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync } from 'node:fs'
import manifest from '../package.json' with { type: 'json' }
const url = 'https://raton.promptima.app'
const dir = `../jeu_rafgab-recettes/recette-${manifest.version}/production`
mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({
  channel: process.env.PW_CHANNEL || 'chrome',
})
const errors = []
async function client() {
  const p = await browser.newPage({
    locale: 'fr-FR',
    hasTouch: true,
    viewport: { width: 1024, height: 768 },
  })
  p.setDefaultTimeout(13000)
  p.on('pageerror', (e) => errors.push(e.name))
  p.on('response', (r) => {
    if (r.status() >= 400) console.log(r.status(), new URL(r.url()).pathname)
  })
  p.on('websocket', (socket) =>
    socket.on('socketerror', () => console.log('WebSocket error')),
  )
  // Keep the measurements from the public smoke test out of user analytics.
  await p.route('**/api/usage', (route) =>
    route.fulfill({ json: { ok: true } }),
  )
  // No test profile or pending retry can write to the public database.
  // The actual availability endpoint is exercised separately. A random
  // collision must not prevent an isolated test player from entering the game.
  await p.route('**/api/availability', (r) =>
    r.fulfill({ json: { available: true, owned: true, suspended: false } }),
  )
  await p.route('**/api/player', (r) => r.fulfill({ json: { ok: true } }))
  return p
}
const check = async (p, s) => p.locator(s).waitFor({ state: 'visible' })
try {
  const a = await client(),
    b = await client()
  // A retry can keep the same SemVer. Wait for this build's service worker
  // and asset names to reach the custom domain before testing the menu.
  const worker = readFileSync('dist/sw.js', 'utf8')
  const assets = [
    ...readFileSync('dist/index.html', 'utf8').matchAll(
      /(?:src|href)="(\/assets\/[^"]+)"/g,
    ),
  ].map((m) => m[1])
  assert.ok(assets.length > 0)
  for (let attempt = 0; attempt < 6; attempt++) {
    const [remote, page] = await Promise.all(
      ['/sw.js', '/'].map((path) =>
        a.request.get(url + path, { headers: { 'Cache-Control': 'no-cache' } }),
      ),
    )
    const html = await page.text()
    const matches =
      remote.ok() &&
      page.ok() &&
      (await remote.text()).trim() === worker.trim() &&
      assets.every((path) => html.includes('"' + path + '"'))
    if (matches) break
    if (attempt === 5)
      throw Error('Le domaine HTTPS ne sert pas encore le build local.')
    await a.waitForTimeout(3000)
  }
  for (const host of [url, 'https://raton-news-cap.pages.dev']) {
    for (const path of [
      '/pilotage/',
      '/pilotage/data',
      '/pilotage/data?view=players',
    ]) {
      const r = await a.request.get(host + path)
      console.log(host + path, r.status())
      assert.equal(r.status(), 403)
    }
  }
  for (const path of [
    '/page-inconnue',
    '/api/page-inconnue',
    '/pilotage/traffic',
  ]) {
    const missing = await a.request.get(url + path)
    const length = (await missing.body()).length
    console.log(path, missing.status(), length)
    assert.equal(missing.status(), 404)
    const source = readFileSync('dist/404.html', 'utf8').trim()
    const html = await missing.text()
    assert.ok(Buffer.byteLength(source) < 2048)
    assert.ok(html.startsWith(source))
    const extra = html.slice(source.length).trim()
    // Cloudflare may append its managed browser check on the custom domain.
    if (extra) assert.ok(extra.includes('/cdn-cgi/challenge-platform/'))
    assert.ok(length < 4096 && !html.includes('/assets/'))
  }
  const config = await a.request.get(url + '/api/rules')
  assert.equal(config.status(), 200)
  console.log('règles', await config.json())
  const profile = await a.request.post(url + '/api/availability', {
    headers: { Origin: url },
    data: { alias: 'Raton-Menthe-72' },
  })
  console.log('disponibilité', profile.status())
  assert.equal(profile.status(), 200)
  assert.equal(typeof (await profile.json()).available, 'boolean')
  await Promise.all([a.goto(url), b.goto(url)])
  await a.waitForFunction(() => document.querySelector('#version')?.textContent)
  const version = await a.textContent('#version')
  console.log(version, await a.textContent('#go'))
  assert.equal(version, 'v' + manifest.version)
  for (const p of [a, b]) {
    await check(p, '#player')
    assert.equal(await p.locator('.profilePanel select').count(), 0)
    await p.tap('#shuffle')
    await p.waitForFunction(() =>
      document
        .querySelector('#identityStatus')
        .textContent.includes('disponible pour toi'),
    )
    const nickname = await p.textContent('#alias')
    await p.tap('#saveProfile')
    await p.locator('#player').waitFor({ state: 'hidden' })
    assert.equal(await p.textContent('#identity span'), nickname)
  }
  console.log('disponibilité vérifiée, enregistrement simulé')
  await a.evaluate(() =>
    document.querySelectorAll('audio').forEach((el) => {
      el.preload = 'metadata'
      el.load()
    }),
  )
  await a.waitForFunction(() =>
    [...document.querySelectorAll('audio')].every((el) => el.duration > 0),
  )
  const audio = await a.evaluate(() =>
    [...document.querySelectorAll('audio')].map((e) => [
      e.id,
      Math.round(e.duration),
    ]),
  )
  assert.equal(audio.length, 3)
  console.log('audio', audio)
  await a.waitForFunction(() => !!navigator.serviceWorker.controller)
  await a.tap('#go')
  await a.tap('#beginHouse')
  await check(a, '#play')
  await a.tap('#pause')
  await a.tap('#home')
  await a.tap('#duo')
  await a.tap('#duoModes button:last-child')
  await a.tap('#createRoom')
  await a.waitForFunction(
    () =>
      document.querySelector('#shareCode')?.textContent ||
      document.querySelector('#duoStatus').textContent.includes('indisponible'),
  )
  const code = await a.textContent('#shareCode')
  if (!code) throw Error(await a.textContent('#duoStatus'))
  await check(a, '#qr')
  await b.tap('#duo')
  await b.fill('#roomCode', code)
  await b.tap('#enterRoom')
  await Promise.all([a.tap('#beginHouse'), b.tap('#beginHouse')])
  await Promise.all([check(a, '#partner'), check(b, '#partner')])
  const first = await b.textContent('#time')
  await b.waitForFunction(
    (v) => document.querySelector('#time').textContent !== v,
    first,
  )
  await a.tap('#pause')
  await check(b, '#ready')
  await b.tap('#ready')
  await a.locator('#lobby').waitFor({ state: 'hidden' })
  await a.context().setOffline(true)
  for (const client of [a, b])
    await client.waitForFunction(() =>
      document.querySelector('#duoStatus').textContent.includes('Reconnexion'),
    )
  await a.context().setOffline(false)
  for (const client of [a, b])
    await client.locator('#lobby').waitFor({ state: 'hidden' })
  console.log('Reconnexion automatique des deux joueurs OK')
  await b.keyboard.down('ArrowLeft')
  await b.waitForTimeout(500)
  await b.keyboard.up('ArrowLeft')
  console.log(
    'duo',
    await a.textContent('#partner'),
    await b.textContent('#partner'),
    await b.textContent('#time'),
  )
  await a.screenshot({ path: dir + '/duo.png' })
  await b.tap('#pause')
  await a.tap('#quitDuo')
  await check(b, '#invite')
  await a.context().setOffline(true)
  await a.reload()
  await a.tap('#continue')
  await check(a, '#play')
  console.log('reprise PWA hors connexion OK')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
