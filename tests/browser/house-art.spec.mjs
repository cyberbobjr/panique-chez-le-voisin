import { test, expect } from '@playwright/test'
import { build } from 'vite'
import { readFile } from 'node:fs/promises'

test.use({
  launchOptions: { executablePath: process.env.PW_EXECUTABLE_PATH },
  channel: process.env.PW_CHANNEL,
  viewport: { width: 1080, height: 660 },
  offline: true,
})

test('six décors, signaux, saut, surprises et réduction des animations', async ({
  page,
}, info) => {
  const [bundle] = await build({
    configFile: false,
    publicDir: false,
    logLevel: 'error',
    build: {
      write: false,
      lib: {
        entry: 'tests/fixtures/house-art.ts',
        formats: ['iife'],
        name: 'art',
      },
    },
  })
  const css = await readFile(
    'frontend/adapters/browser/event-banner.css',
    'utf8',
  )
  await page.setContent(`<style>${css}
    body{margin:0;background:#173248;font:700 18px system-ui}
    [hidden]{display:none!important}</style>
    <div id="event" hidden></div><div id="view"></div><canvas id="face" hidden></canvas>`)
  await page.addScriptTag({ content: bundle.output[0].code })
  const mode = await page.evaluate(() => {
    art.mount(document.querySelector('#view'))
    return art.renderMode()
  })
  info.annotations.push({ type: 'rendu', description: mode })
  for (const theme of [0, 1, 2, 3, 4, 5]) {
    const result = await page.evaluate((theme) => {
      const g = new art.Game({
        difficulty: 4,
        seed: theme ? 1 : 38,
        theme,
      })
      const kinds = new Set(g.mechanisms[0].map((m) => m.kind))
      if (!theme && g.neighborhood.dog?.phase === 'sleep') kinds.add('sleep')
      const badges = new Set()
      const icon = document.createElement('canvas')
      icon.width = icon.height = 48
      const empty = icon.toDataURL()
      for (const kind of kinds) {
        art.mechanismBadge(icon, kind)
        const pixels = icon.toDataURL()
        if (pixels !== empty) badges.add(pixels)
      }
      art.houseBadge(icon, theme)
      if (icon.toDataURL() !== empty) badges.add(icon.toDataURL())
      for (const m of g.mechanisms[0]) {
        if (m.kind === 'sensor') m.angle = Math.PI
        if (m.kind === 'passage') m.phase = 'open'
        if (m.kind === 'gate' || m.kind === 'bridge') m.phase = 'warning'
        if (m.kind === 'train' || m.kind === 'jet') m.phase = 'active'
        if (m.kind === 'train') m.t = 0.8
        if (m.kind === 'spring') {
          g.p = { x: (m.n % 27) + 0.5, y: Math.floor(m.n / 27) + 0.5 }
          g.action()
          art.moveJump(g, 0.35)
        }
      }
      g.elapsed = 1.4
      art.draw(g)
      const gl = document.querySelector('#view canvas').getContext('webgl2')
      return {
        badges: badges.size,
        error: gl?.getError() ?? 0,
        jump: g.motion.jump,
      }
    }, theme)
    expect(result.error).toBe(0)
    expect(result.badges).toBe(theme === 4 ? 3 : 4)
    if (theme === 5) expect(result.jump).toBeGreaterThan(0)
    await page.screenshot({ path: info.outputPath('house-' + theme + '.png') })
  }
  await page.evaluate(() => {
    const screen = document.querySelector('#view canvas')
    if (screen.getContext('webgl2'))
      screen.dispatchEvent(new Event('webglcontextlost'))
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const jets = await page.evaluate(() => {
    const ctx = document.querySelector('#view canvas').getContext('2d')
    const g = new art.Game({ difficulty: 4, seed: 1, theme: 3 })
    const devices = g.mechanisms[0]
    const jet = devices.find((m) => m.kind === 'jet')
    const x = jet.p.x * 40, y = jet.p.y * 40
    return [0, Math.PI / 2].map((angle) => {
      // The warning must leave the water drop in front of the nozzle intact.
      const drop = () => angle
        ? ctx.getImageData(x - 10, y, 20, 20).data.join()
        : ctx.getImageData(x, y - 12, 20, 26).data.join()
      g.mechanisms[0] = devices.filter((m) => m !== jet)
      art.draw(g)
      const floor = drop()
      g.mechanisms[0] = devices
      const tiles = new Set()
      function render(phase) {
        Object.assign(jet, { angle, phase })
        art.draw(g)
        tiles.add(ctx.getImageData(x - 20, y - 20, 40, 40).data.join())
        return drop()
      }
      const idle = render('idle'), warning = render('warning')
      render('active')
      render('recovery')
      return { phases: tiles.size, visible: idle !== floor && warning === idle }
    })
  })
  for (const jet of jets) expect(jet).toEqual({ phases: 4, visible: true })
  const checks = await page.evaluate(() => {
    const canvas = document.querySelector('#view canvas')
    const banner = document.getElementById('event')
    const phases = new Set(),
      icons = new Set()
    let restored = true,
      still = true
    art.setLanguage('de')
    for (const kind of art.eventKinds) {
      const g = new art.Game({ difficulty: 4, seed: 1, theme: 5 })
      g.owners[0].special.phase = 'sleep'
      g.night = true
      art.draw(g)
      const neutral = canvas.toDataURL()
      g.elapsed = 1
      art.draw(g)
      still &&= neutral === canvas.toDataURL()
      Object.assign(g.calendar, {
        kind,
        phase: 'warning',
        left: 4,
        duration: 15,
      })
      art.draw(g)
      if (!banner.hidden && banner.innerText.includes('Bald'))
        phases.add(banner.innerText)
      icons.add(banner.querySelector('canvas').toDataURL())
      art.advanceEvents([g], 6)
      art.draw(g)
      if (
        !banner.hidden &&
        banner.innerText.includes('13 s') &&
        neutral !== canvas.toDataURL()
      )
        phases.add(banner.innerText)
      art.advanceEvents([g], 11)
      art.draw(g)
      if (banner.innerText.includes('Letzte Sekunden'))
        phases.add(banner.innerText)
      art.advanceEvents([g], 2)
      art.draw(g)
      restored &&= banner.hidden && neutral === canvas.toDataURL()
    }
    return {
      phases: phases.size,
      icons: icons.size,
      restored,
      still,
      mode: art.renderMode(),
    }
  })
  expect(checks).toEqual({
    phases: 15,
    icons: 5,
    restored: true,
    still: true,
    mode: 'Canvas 2D',
  })
})
