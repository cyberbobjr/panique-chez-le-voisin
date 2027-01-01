import { GameResult } from '../../domain/feedback.ts'
import { unlocks } from '../../domain/achievements.ts'
import { paintHud } from './hud'
import { showBriefing, closeBriefing, neighborName } from './briefing'
import { version } from '../../../package.json'
import { releaseNotice } from '../../application/news'
import { notices, report } from './exploits'
import { modeFor } from '../../domain/rules.ts'
import { lobby } from './lobby'
import { hosted, online } from './online'
import { setupIdentity } from './player'
import { joystick } from './joystick'
import { setupUpdates, setupNews } from './updates'
import { Session } from '../../application/session.ts'
import { local } from '../storage/local.ts'
import { t, setLanguage, languages, languageNames, help, textKey } from './i18n'
import { Soundtrack } from './music'
import { playEffect } from './effects'
import { framing, cameraOffset } from './camera'
import { Game } from '../../domain/game'
import { setupShop } from './shop'
import { themeChoices } from '../../domain/profile'
import { draw, mount, renderMode, resetSprites } from './art'

const $ = (s: string) => document.querySelector<HTMLElement>(s)!
const menu = $('#menu'),
  play = $('#play'),
  zone = $('#zone'),
  stick = $('#stick'),
  knob = $('#stick i')
const dialog = document.querySelector('dialog')!
const touch =
  matchMedia('(any-pointer:coarse)').matches || navigator.maxTouchPoints > 0
const session = new Session(local)
const identity = setupIdentity(local, online, hosted)
const language = $('#language') as HTMLButtonElement
const picker = $('#languages') as HTMLDialogElement
const names: Record<string, string> = languageNames
for (const code of languages) {
  const button = document.createElement('button')
  button.lang = button.value = code
  button.textContent = names[code]
  button.onclick = () => {
    picker.close()
    if (code === language.value) return
    language.value = setLanguage(code)
    if (mounted) resetSprites()
    local.write(languageKey, code)
    translate()
    show('menu')
    sound('action')
  }
  $('#choices').append(button)
}
language.onclick = () => {
  picker.showModal()
  picker.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus()
}
$('#dismissLanguages').onclick = () => picker.close()
const languageKey = 'panique-language'
language.value = setLanguage(local.read(languageKey) || navigator.language)
const updates = setupUpdates(
  document.querySelector<HTMLButtonElement>('#version')!,
  () => state === 'menu',
)
const news = setupNews(
  document.querySelector<HTMLDialogElement>('#whatsNew')!,
  document.querySelector<HTMLButtonElement>('#readNews')!,
  releaseNotice(local, version),
)
const staticText = [...document.querySelectorAll<HTMLElement>('[data-i18n]')]
const aria = [...document.querySelectorAll<HTMLElement>('[data-aria]')]
function translate() {
  document.documentElement.lang = language.value
  identity.translate()
  $('#duo').textContent = t('room.play')
  language.textContent = '🌐 ' + names[language.value] + ' ▾'
  language.ariaLabel = t('menu.language') + ' · ' + names[language.value]
  $('#languageTitle').textContent = '🌐 ' + t('menu.language')
  for (const button of picker.querySelectorAll<HTMLButtonElement>(
    '#choices button',
  ))
    button.setAttribute('aria-pressed', String(button.value === language.value))
  for (const el of staticText) el.textContent = t(textKey(el.dataset.i18n))
  for (const el of aria)
    el.setAttribute('aria-label', t(textKey(el.dataset.aria)))
  for (const link of document.querySelectorAll<HTMLAnchorElement>('#links a')) {
    link.title = t('links.newTab')
    link.ariaLabel = link.firstChild!.textContent!.trim() + ' · ' + link.title
  }
  updates.translate()
  news.translate()
  updateSoundButton()
  document.title = t('game.title') + ' ' + t('game.subtitle')
  const movement = touch ? t('controls.move') : t('hud.keys')
  const action =
    t(touch ? 'controls.touch' : 'controls.keyboard') +
    ' ' +
    t('controls.action')
  $('#instructions').replaceChildren(
    ...[movement, action, ...help.map((k) => t(k)), t('duel.invite')].map(
      (v) => {
        const p = document.createElement('p')
        p.textContent = v
        return p
      },
    ),
  )
  $('#saveError').textContent = t(
    session.invalidSave ? 'save.invalid' : 'save.unavailable',
  )
}
const modes = [...document.querySelectorAll<HTMLButtonElement>('#modes button')]
let state: 'menu' | 'play' | 'pause' | 'end' = 'menu'
let game: Game,
  level = session.saved?.mode ?? 0,
  last = 0,
  mounted = false
const muteKey = 'panique-muted'
let muted = local.read(muteKey) === '1'
let audio: AudioContext | undefined
let music: Soundtrack | undefined
function syncMusic() {
  if (!music) return
  if (
    muted ||
    document.hidden ||
    state === 'pause' ||
    state === 'end' ||
    (state === 'play' && duo.paused)
  )
    music.select(null)
  else
    music.select(
      state === 'menu'
        ? 'menu'
        : game.chased && !game.hidden
          ? 'chase'
          : 'gameplay',
    )
}

function unlock() {
  if (muted) return
  try {
    audio ??= new AudioContext()
    music ??= new Soundtrack(audio)
    if (audio.state !== 'running') void audio.resume().catch(() => {})
    syncMusic()
  } catch {}
}
// A tap anywhere on the menu unlocks audio, including on mobile Safari.
function activateAudio(event: Event) {
  if (event.target instanceof Element && event.target.closest('#sound,#go'))
    return
  if (!audio || audio.state !== 'running') unlock()
}
document.addEventListener('pointerup', activateAudio, true)
document.addEventListener('keydown', activateAudio, true)
document.addEventListener('click', activateAudio, true)
function sound(name: string) {
  if (audio && !muted && !document.hidden) playEffect(audio, name)
}
function updateSoundButton() {
  $('#sound').textContent = muted ? '🔇' : '🔊'
  $('#sound').ariaLabel = muted ? t('sound.enable') : t('sound.mute')
}
$('#sound').onclick = () => {
  muted = !muted
  local.write(muteKey, muted ? '1' : null)
  updateSoundButton()
  if (muted) syncMusic()
  else unlock()
  sound('action')
}
const profile = session.profile
function saveProfile() {
  if (!session.saveProfile()) $('#unsaved').hidden = false
}
function checkpoint() {
  if (!session.invalidSave) $('#saveError').textContent = t('save.unavailable')
  const ok = session.checkpoint(game)
  $('#saveError').hidden = ok
  return ok
}
function syncOptions() {
  $('#theme').textContent = t(themeChoices[profile.theme])
  $('#theme').ariaLabel =
    t(themeChoices[profile.theme]) + ', ' + t('theme.change')
  $('#night').textContent = profile.night ? t('time.night') : t('time.day')
  $('#night').setAttribute('aria-pressed', String(profile.night))
  $('#shop').textContent = t('shop.title') + ' · ' + profile.coins + ' 🪙'
}
setupShop(profile, () => {
  saveProfile()
  syncOptions()
  unlock()
  sound('bonus')
})
$('#theme').onclick = () => {
  profile.theme = (profile.theme + 1) % themeChoices.length
  saveProfile()
  syncOptions()
}
$('#night').onclick = () => {
  profile.night = !profile.night
  saveProfile()
  refresh()
}
const messages = notices($('#toast'), (key, amount) => {
  if (profile.reward(key, amount) || amount) {
    saveProfile()
    nextSave = 0
  }
})
function reward(key: string, amount: number) {
  const title = profile.reward(key, amount)
  if (title || amount) {
    saveProfile()
    nextSave = 0
  }
  if (title) messages.badge(title)
}

function encounter(g: Game) {
  messages.begin(g)
  if (g.started) return
  const discoveries = session.encounter(g)
  if (discoveries.length)
    messages.discover(discoveries.map(neighborName).join(' · '))
  if (profile.completeAlbum) unlocks('district').forEach((id) => reward(id, 0))
  saveProfile()
}

function progress(g: Game, shared = false) {
  const paid = session.payEvent(g)
  if (paid === null) $('#unsaved').hidden = false
  if (paid !== false) nextSave = 0
  for (const key of g.neighborhood.awards)
    if (!profile.unlocked.includes(key)) reward(key, 0)
  if (g.result === GameResult.victory && !g.wonRecorded) {
    if (session.victory(g)) unlocks('pair').forEach((id) => reward(id, 0))
    const badges = session.houseRewards(g)
    for (const id of badges) reward(id, 0)
    messages.complete(g, badges)
    saveProfile()
  }
  messages.update(g, shared)
}

function refresh() {
  syncOptions()
  const [previous, best] = session.records(
    level,
    state === 'menu' ? profile.night : game.night,
  )
  $('#last').textContent = String(previous)
  $('#best').textContent = '★ ' + best
  const duration = modeFor(session.configuration.current, level).seconds
  const floors = level === 4 ? 2 : level + 1
  $('#details').textContent =
    level === 3
      ? t('challenge.details', session.configuration.current.stages[0].seconds)
      : (duration % 60
          ? Math.floor(duration / 60) +
            ':' +
            String(duration % 60).padStart(2, '0')
          : duration / 60 + ' min') +
        ' · ' +
        (level === 4
          ? t('mode.surprisesHint')
          : floors === 1
            ? t('house.oneFloor')
            : t('house.floors', floors)) +
        ' · ' +
        20 * floors +
        ' ' +
        t('score.coins')
  modes.forEach((b, i) => b.setAttribute('aria-pressed', String(i === level)))
}
modes.forEach(
  (b, i) =>
    (b.onclick = () => {
      level = i
      refresh()
    }),
)
play.classList.toggle('touch', touch)
$('#help').onclick = () => dialog.showModal()
$('#close').onclick = () => dialog.close()

const keys = new Set<string>()
let pointer: number | null = null,
  radius = 30,
  baseX = 0,
  baseY = 0,
  dx = 0,
  dy = 0
function release() {
  if (pointer !== null && zone.hasPointerCapture(pointer))
    zone.releasePointerCapture(pointer)
  pointer = null
  dx = dy = 0
  stick.style.transform = knob.style.transform = ''
}
function drag(e: PointerEvent) {
  if (pointer !== e.pointerId) return
  const input = joystick(e.clientX - baseX, e.clientY - baseY, radius)
  dx = input.x
  dy = input.y
  knob.style.transform =
    'translate(' + dx * radius + 'px,' + dy * radius + 'px)'
}
zone.onpointerdown = (e) => {
  if (pointer !== null || state !== 'play') return
  e.preventDefault()
  pointer = e.pointerId
  zone.setPointerCapture(pointer)
  baseX = e.clientX
  baseY = e.clientY
  const r = stick.getBoundingClientRect()
  radius = r.width * 0.28
  const bounds = zone.getBoundingClientRect()
  const centerX = Math.max(
    bounds.left + r.width / 2,
    Math.min(bounds.right - r.width / 2, baseX),
  )
  const centerY = Math.max(
    bounds.top + r.height / 2,
    Math.min(bounds.bottom - r.height / 2, baseY),
  )
  stick.style.transform =
    'translate(' +
    (centerX - r.left - r.width / 2) +
    'px,' +
    (centerY - r.top - r.height / 2) +
    'px)'
}
zone.onpointermove = drag
zone.onpointerup =
  zone.onpointercancel =
  zone.onlostpointercapture =
    (e) => {
      if (pointer === e.pointerId) release()
    }
window.onresize = release
document.oncontextmenu = (e) => {
  if (state === 'play') e.preventDefault()
}
function interact() {
  if (duo.active) duo.input(0, 0, true)
  else game.action()
}
const actionButton = $('#action')
actionButton.onpointerdown = (e) => {
  if (state !== 'play') return
  e.preventDefault()
  interact()
  hud()
}
actionButton.onclick = (e) => {
  if (!e.detail && state === 'play') interact()
}
let sampleStart = 0,
  frames = 0,
  fps = 0,
  nextHud = 0
function show(next: typeof state) {
  const returning = state !== 'menu' && next === 'menu'
  state = next
  syncMusic()
  $('#identity').hidden = $('#shop').hidden = state !== 'menu'
  if (state !== 'play') $('#toast').hidden = true
  $('#report').hidden = true
  keys.clear()
  release()
  play.hidden = state === 'menu'
  menu.hidden = state === 'play'
  menu.classList.toggle('overlay', state !== 'menu')
  $('#settings').hidden = $('#help').hidden = state !== 'menu'
  $('#home').hidden = state === 'menu'
  $('#result').hidden = state === 'menu'
  const saved = state === 'menu' && session.saved
  $('#preferences').hidden = state !== 'menu'
  $('#links').hidden = state !== 'menu'
  $('#continue').hidden = !saved
  $('#home').textContent = t(
    state === 'pause' && $('#saveError').hidden
      ? 'button.saveQuit'
      : 'button.menu',
  )
  $('#go').textContent = t(
    state === 'pause'
      ? 'button.resume'
      : state === 'end'
        ? 'button.replay'
        : saved
          ? 'button.new'
          : 'button.play',
  )
  if (state === 'menu') {
    if (returning) identity.retry()
    const span = document.createElement('span')
    span.textContent = t('game.subtitle')
    $('h1').replaceChildren(t('game.title'), span)
    if (saved)
      $('#continue').textContent =
        t('button.resume') +
        ' · ' +
        (saved.round
          ? t('house.title') + ' ' + saved.round
          : saved.score + '/' + saved.total + ' 🪙')
  }
  $('#performance').hidden = state !== 'pause'
  if (state === 'play') {
    frames = fps = sampleStart = nextHud = 0
  }
  if (state === 'pause') {
    const mode = renderMode()
    $('#performance').textContent =
      (mode === 'render.software' ? t(mode) : mode) +
      ' · ' +
      (fps ? fps + ' FPS' : t('render.measuring'))
    report($('#report'), game)
    $('h1').textContent = t('menu.pause')
    $('#result').textContent = game.round
      ? t('mode.challenge') +
        ' · ' +
        t('house.title') +
        ' ' +
        game.round +
        ' · ' +
        game.points +
        ' ' +
        t('score.points')
      : game.score + ' / ' + game.total + ' ' + t('score.coins')
  }
  refresh()
}
const replace = $('#replace') as HTMLDialogElement
$('#cancel').onclick = () => replace.close()
$('#new').onclick = () => {
  replace.close()
  startGame()
}
$('#continue').onclick = () => {
  if (session.saved) startGame(session.saved)
}
$('#go').onclick = () => {
  if (state === 'menu' && session.saved) {
    replace.showModal()
    $('#cancel').focus()
    return
  }
  startGame(state === 'end' && game.cleared ? session.saved : null)
}
function startGame(saved: Game | null = null) {
  if (state === 'pause') return enterGame()
  const pending = saved ?? session.start(level)
  function begin() {
    closeBriefing()
    game = pending
    level = game.mode
    if (!mounted) {
      mount(view)
      mounted = true
    }
    overview = false

    void identity.usage({
      mode: level === 4 ? 8 : level,
      event: !saved || !game.elapsed ? 'start' : 'resume',
    })
    encounter(game)
    game.onReward = reward
    game.sound = sound
    checkpoint()
    enterGame()
  }
  if (pending.started || pending.elapsed > 0) begin()
  else
    showBriefing(pending, begin, false, () => {
      closeBriefing()
      show('menu')
    })
}
function enterGame() {
  show('play')
  unlock()
  fitBoard()
  draw(game)
  hud()
  last = performance.now()
}
$('#home').onclick = () => {
  if (state === 'pause') checkpoint()
  show('menu')
}
window.addEventListener('pagehide', pause)
function pause() {
  if (duo.active) {
    duo.pause()
    return
  }
  if (state === 'play') {
    progress(game)
    checkpoint()
    show('pause')
  }
}
$('#pause').onclick = pause
window.onblur = pause
document.onvisibilitychange = () => {
  if (document.hidden) pause()
  syncMusic()
}
window.onkeydown = (e) => {
  if (document.querySelector('dialog[open]')) return
  if (e.key === 'Escape' && !e.repeat) {
    if (state === 'pause') $('#go').click()
    else pause()
    return
  }
  if (
    state !== 'play' ||
    ![
      'ArrowRight',
      'ArrowLeft',
      'ArrowUp',
      'ArrowDown',
      'KeyA',
      'KeyD',
      'KeyS',
      'KeyW',
      'ShiftLeft',
      'ShiftRight',
      'Space',
    ].includes(e.code)
  )
    return
  e.preventDefault()
  keys.add(e.code)
  if (e.code === 'Space' && !e.repeat) interact()
}
window.onkeyup = (e) => keys.delete(e.code)
function finish() {
  void identity.usage({
    mode: level === 4 ? 8 : level,
    event:
      game.result === GameResult.caught
        ? 'caught'
        : game.result === GameResult.timeout
          ? 'timeout'
          : 'win',
  })
  const { record, saved } = session.finish(game)
  $('#saveError').hidden = saved
  show('end')
  report($('#report'), game)
  $('h1').textContent = game.cleared
    ? t('house.completed', game.round)
    : t(game.result)
  if (game.cleared) $('#go').textContent = t('house.next')
  $('#result').textContent =
    (record ? t('score.record') + ' ' : '') +
    (game.round
      ? (game.cleared ? '' : t('house.title') + ' ' + game.round + ' · ') +
        game.points +
        ' ' +
        t('score.points')
      : game.score +
        ' / ' +
        game.total +
        ' ' +
        t('score.coins') +
        (game.score === game.total
          ? ' · ' + Math.ceil(game.time) + ' ' + t('time.remaining')
          : ''))
  if (game.bonusCoins)
    $('#result').textContent +=
      ' · +' + game.bonusCoins + ' 🪙 ' + t('score.inShop')
  sound(record || game.score === game.total ? 'win' : 'end')
  if (
    (record || game.score === game.total) &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches
  )
    for (let i = 0; i < 36; i++) {
      const spark = document.createElement('i')
      spark.className = 'spark'
      spark.style.left = Math.random() * 96 + '%'
      spark.style.animationDelay = Math.random() * 0.55 + 's'
      spark.style.background = ['#ffcd19', '#67ffe4', '#ff829b'][i % 3]
      menu.append(spark)
      setTimeout(() => spark.remove(), 2700)
    }
}
const view = $('#view')
const duo = lobby(
  (g) => {
    if (!mounted) {
      mount(view)
      mounted = true
    }
    game = g
    if (!duo.duel) encounter(g)
    else $('#toast').hidden = true
    overview = false
    show('play')
    fitBoard()
    hud()
    last = performance.now()
  },
  () => show('menu'),
  identity.usage,
  (g) => {
    progress(g, true)
    if (g.result && g.mode === 4) session.finishDuo(g)
  },
  profile,
  sound,
  (night) => session.records(9, night),
  () => session.lastTheme,
  () => session.configuration.current,
  (match, seat, earned) => {
    if (session.payDuel(match, seat, earned) === null)
      $('#unsaved').hidden = false
  },
)
const overviewButton = $('#overview')
let overview = false
let frameWidth = 0,
  frameHeight = 0,
  camera = framing(0, 0, touch, false)
overviewButton.onclick = () => {
  overview = !overview
  fitBoard()
}
function fitBoard() {
  camera = framing(frameWidth, frameHeight, touch, overview)
  view.style.width = camera.width + 'px'
  view.style.height = camera.height + 'px'
  view.style.setProperty('--board', camera.board + 'px')
  overviewButton.hidden = !camera.follow
  overviewButton.textContent = overview ? t('camera.follow') : t('camera.map')
  if (game) trackPlayer()
}
function trackPlayer() {
  const x = cameraOffset(
    camera.board,
    camera.width,
    game.focus.x * camera.scale,
  )
  const y = cameraOffset(
    15 * camera.scale,
    camera.height,
    game.focus.y * camera.scale,
  )
  view.style.setProperty('--shift', -x + 'px')
  view.style.setProperty('--rise', -y + 'px')
}
new ResizeObserver(([entry]) => {
  frameWidth = entry.contentRect.width
  frameHeight = entry.contentRect.height
  fitBoard()
}).observe($('main'))
function hud() {
  if (!duo.duel) progress(game, duo.active)
  paintHud(game, duo, touch)
}
const held = (a: string, b: string) => Number(keys.has(a) || keys.has(b))
let nextSave = 0
function frame(now: number) {
  if (state === 'play') {
    let dt = Math.min(0.5, (now - last) / 1000)
    const x = held('ArrowRight', 'KeyD') - held('ArrowLeft', 'KeyA') + dx
    const y = held('ArrowDown', 'KeyS') - held('ArrowUp', 'KeyW') + dy
    if (duo.active) {
      if (duo.paused) {
        keys.clear()
        release()
      }
      const pace = held('ShiftLeft', 'ShiftRight')
        ? 0.34 / Math.max(1, Math.hypot(x, y))
        : 1
      duo.input(x * pace, y * pace)
      if (!duo.paused && !duo.captured && dt > 0)
        game.predict(x * pace, y * pace, Math.min(dt, 0.033))
      draw(game, duo.other, duo.seat, duo.captured)
      if (camera.follow && !overview) trackPlayer()
      if (now >= nextHud) {
        hud()
        nextHud = now + 50
        syncMusic()
      }
      last = now
      requestAnimationFrame(frame)
      return
    }
    const before = Math.ceil(game.time)
    while (dt > 0) {
      const pace = held('ShiftLeft', 'ShiftRight')
        ? 0.34 / Math.max(1, Math.hypot(x, y))
        : 1
      game.tick(Math.min(dt, 1 / 60), x * pace, y * pace)
      dt -= 1 / 60
    }
    if (Math.ceil(game.time) < before && game.time <= 10) sound('tick')
    draw(game)
    if (camera.follow && !overview) trackPlayer()
    if (now >= nextHud || game.result) {
      hud()
      nextHud = now + 50
    }
    if (!sampleStart) sampleStart = now
    else frames++
    if (now - sampleStart >= 1000) {
      fps = Math.round((1000 * frames) / (now - sampleStart))
      sampleStart = now
      frames = 0
    }
    if (game.result) finish()
    else {
      if (now >= nextSave) {
        checkpoint()
        nextSave = now + 5000
      }
      syncMusic()
    }
  }
  last = now
  requestAnimationFrame(frame)
}
$('#saveError').hidden = !session.invalidSave
translate()
show('menu')
identity.start(() => {
  if (state === 'menu' && !document.querySelector('dialog[open]'))
    news.start(duo.openInvitation)
  else duo.openInvitation()
})
requestAnimationFrame(frame)
if (hosted) {
  let loading = false
  async function sync() {
    if (loading) return
    loading = true
    if ((await session.configuration.refresh(online)) && state === 'menu')
      refresh()
    loading = false
  }
  void sync()
  window.addEventListener('online', sync)
  window.addEventListener('focus', sync)
  setInterval(() => {
    if (!document.hidden && state === 'menu') {
      void sync()
      identity.retry()
    }
  }, 60000)
  if ('serviceWorker' in navigator && import.meta.env.PROD)
    void updates.watch().catch(() => {})
}
