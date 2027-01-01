import { test, expect } from '@playwright/test'
import { build } from 'vite'

test.use({
  launchOptions: { executablePath: process.env.PW_EXECUTABLE_PATH },
  channel: process.env.PW_CHANNEL,
  viewport: { width: 1080, height: 780 },
  offline: true,
})

// Bundle a standalone render fixture in memory. No game profile, dev server,
// generated site or saved game is involved in this check.
test('portraits animés, indices et passage de WebGL à Canvas', async ({
  page,
}, info) => {
  const bundle = await build({
    configFile: false,
    publicDir: false,
    logLevel: 'error',
    build: {
      write: false,
      lib: {
        entry: 'tests/fixtures/neighbor-art.ts',
        formats: ['iife'],
        name: 'art',
      },
    },
  })
  await page.setContent(
    '<style>body{margin:0;background:#ffe8bc}</style><div id="view"></div><canvas id="face" hidden></canvas>',
  )
  await page.addScriptTag({ content: bundle[0].output[0].code })
  const results = await page.evaluate(() => {
    const faces = new Set()
    const mysteries = new Set()
    const animated = []
    const { kinds } = art
    for (const mystery of [false, true]) {
      const row = document.createElement('div')
      document.body.append(row)
      for (const kind of kinds) {
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = 88
        row.append(canvas)
        art.portrait(canvas, kind, 0, mystery)
        const image = canvas.toDataURL()
        if (mystery) mysteries.add(image)
        else {
          faces.add(image)
          art.portrait(canvas, kind, 2.3)
          if (canvas.toDataURL() !== image) animated.push(kind)
        }
      }
    }
    const costumes = new Set()
    const canvas = document.createElement('canvas')
    canvas.width = 72
    canvas.height = 64
    for (let animal = 0; animal < 6; animal++)
      for (let costume = 0; costume < 11; costume++) {
        art.preview(canvas, costume, animal)
        costumes.add(canvas.toDataURL())
      }
    return {
      animated,
      faces: faces.size,
      mysteries: mysteries.size,
      costumes: costumes.size,
    }
  })
  expect(results.faces).toBe(7)
  expect(results.mysteries).toBe(7)
  expect(results.animated).toHaveLength(7)
  expect(results.costumes).toBe(66)
  const mode = await page.evaluate(() => {
    const g = new art.Game({
      difficulty: 3,
      seed: 68,
      round: 11,
      rules: {
        stages: [{ from: 1, owners: 8, seconds: 190 }],
        chasePercent: 100,
      },
    })
    art.addDog(g)
    const cast = [
      ['sleeper', 'sleep'],
      ['detective', 'track'],
      ['athlete', 'ready'],
      ['athlete', 'recover'],
      ['grandma', 'inspect'],
      ['handyman', 'repair'],
      ['sleeper', 'wake'],
      ['classic', 'idle'],
    ]
    for (const [i, o] of g.owners.entries()) {
      const x = 3 + (i % 4) * 6,
        y = i < 4 ? 3 : 9
      o.enemy = { x: x + 0.5, y: y + 0.5 }
      o.kind = cast[i][0]
      Object.assign(o.special, {
        phase: cast[i][1],
        focus: y * 27 + x + 1,
        left: 0.6,
      })
      if (i === 2) o.hunt = 2
    }
    const h = g.neighborhood
    Object.assign(h.dog, { p: { x: 12.5, y: 12.5 }, phase: 'bark', left: 0.8 })
    for (let i = 0; i < art.behavior.trailLimit; i++) {
      const p = {
        x: 5.5 + i,
        y: 6.5,
        z: 0,
        id: i,
        left: 1 - i / art.behavior.trailLimit,
        life: 1,
      }
      h.tracks.push(p)
      h.scents.push(p)
    }
    art.mount(document.querySelector('#view'))
    art.draw(g)
    window.fixture = g
    return art.renderMode()
  })
  await page.screenshot({ path: info.outputPath('plateau.png') })
  info.annotations.push({ type: 'rendu initial', description: mode })
  const fallback = await page.evaluate(() => {
    const view = document.querySelector('#view')
    const gl = view.firstChild.getContext('webgl2')
    const g = window.fixture
    g.owners[0].special.phase = g.owners[6].special.phase = 'idle'
    g.owners[2].special.phase = 'sprint'
    art.draw(g) // Eight active vision cones and both trails at maximum length.
    if (gl) view.firstChild.dispatchEvent(new Event('webglcontextlost'))
    const ctx = view.firstChild.getContext('2d')
    const region = (x, y, w, h) => ctx.getImageData(x, y, w, h).data.join()
    const images = new Set()
    for (const phase of ['patrol', 'sniff', 'bark', 'eat']) {
      g.neighborhood.dog.phase = phase
      art.draw(g)
      images.add(region(450, 435, 100, 100))
    }
    // At fixed game time, changes in these areas can only come from each cue.
    const before = [region(150, 350, 60, 60), region(390, 350, 60, 60)]
    g.owners[4].special.phase = g.owners[5].special.phase = 'idle'
    art.draw(g)
    const interventions = [
      region(150, 350, 60, 60),
      region(390, 350, 60, 60),
    ].every((pixels, i) => pixels !== before[i])
    const traces = new Set()
    for (const list of [[], g.neighborhood.tracks, g.neighborhood.scents]) {
      list.length = 0
      art.draw(g)
      traces.add(region(200, 230, 40, 50))
    }
    return {
      phases: images.size,
      traces: traces.size,
      interventions,
      mode: art.renderMode(),
      error: gl?.getError() ?? 0,
    }
  })
  expect(fallback).toEqual({
    phases: 4,
    traces: 3,
    interventions: true,
    mode: 'Canvas 2D',
    error: 0,
  })
  await page.screenshot({ path: info.outputPath('secours.png') })
})
