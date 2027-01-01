import { hosted, online } from './online'
import { setupIdentity } from './player'
import { setupShop } from './shop'
import { setupUpdates, setupNews } from './updates'
import { version } from '../../../package.json'
import { releaseNotice } from '../../application/news'
import { Session, duoRecordLevel } from '../../application/session.ts'
import { local } from '../storage/local.ts'
import { t } from './i18n'
import { Soundtrack } from './music'
import { playEffect } from './effects'
import { createArt } from './art'
import { lobby } from './lobby'
import { GameMode } from '../../../shared/domain/modes.ts'
import { createScreenMachine } from './screen-machine.ts'
import { createGameLoop } from './game-loop.ts'
import { createInput } from './input-controller.ts'
import { createAudio } from './audio-controller.ts'
import { createBoardFrame } from './board-frame.ts'
import { createProgression } from './progression'
import { createMenu } from './menu'
import { createScreenView } from './screen-view'
import { createPlayFrame } from './play-frame'
import { createRun } from './run'
import { createTranslator, setupLanguages } from './page-text'
import { startOnlineSync } from './online-sync'
import { $ } from './dom'

// Composition root: builds the collaborators of the page and connects them.
const session = new Session(local)
const profile = session.profile
const identity = setupIdentity(local, online, hosted)
const screen = createScreenMachine()
const art = createArt()
const view = $('#view')
const touch =
  matchMedia('(any-pointer:coarse)').matches || navigator.maxTouchPoints > 0
const updates = setupUpdates(
  document.querySelector<HTMLButtonElement>('#version')!,
  () => screen.state === 'menu',
)
const news = setupNews(
  document.querySelector<HTMLDialogElement>('#whatsNew')!,
  document.querySelector<HTMLButtonElement>('#readNews')!,
  releaseNotice(local, version),
)
const audio = createAudio({
  storage: local,
  button: $('#sound'),
  situation: () => ({ state: screen.state, paused: duo.paused, game: run.game() }),
  hidden: () => document.hidden,
  createContext: () => new AudioContext(),
  createSoundtrack: (context) => new Soundtrack(context),
  playEffect,
})
const progression = createProgression({
  session,
  profile,
  requestSave: () => playFrame.requestSave(),
})
const menu = createMenu({
  session,
  profile,
  touch,
  saveProfile: progression.saveProfile,
  night: () => (screen.state === 'menu' ? profile.night : run.current().night),
})
const input = createInput({
  zone: $('#zone'),
  stick: $('#stick'),
  knob: $('#stick i'),
  action: $('#action'),
  isPlaying: () => screen.state === 'play',
  onAction: (fromPointer) => {
    run.interact()
    if (fromPointer) run.hud()
  },
  onEscape: () => run.escape(),
})
const board = createBoardFrame({
  view,
  overviewButton: $('#overview') as HTMLButtonElement,
  frame: $('main'),
  touch,
  focus: () => run.game()?.focus,
  label: (overview) => t(overview ? 'camera.follow' : 'camera.map'),
})
const loop = createGameLoop(
  {
    clock: () => performance.now(),
    schedule: (callback) => requestAnimationFrame(callback),
  },
  {
    isPlaying: () => screen.state === 'play',
    step: (now, dt) => playFrame.step(now, dt),
  },
)
const duo = lobby({
  play: (g) => run.playDuel(g),
  home: () => show('menu'),
  report: (data) => identity.usage(data),
  progress: (g) => {
    progression.progress(g, true)
    if (g.result && g.mode === GameMode.Surprises) session.finishDuo(g)
  },
  profile,
  sound: audio.play,
  records: (night) => session.records(duoRecordLevel, night),
  lastTheme: () => session.lastTheme,
  settings: () => session.configuration.current,
  pay: progression.payDuel,
})
const playFrame = createPlayFrame({
  game: () => run.current(),
  duo,
  input,
  board,
  audio,
  draw: art.draw,
  hud: () => run.hud(),
  checkpoint: () => run.checkpoint(),
  finish: () => run.finish(),
})
const show = createScreenView({
  screen,
  session,
  game: () => run.current(),
  audio,
  input,
  menu,
  identity,
  renderMode: () => art.renderMode(),
  fps: () => playFrame.fps(),
  resetSampling: () => playFrame.resetSampling(),
})
const run = createRun({
  session,
  menu,
  show,
  state: () => screen.state,
  art,
  view,
  duo,
  touch,
  usage: (data) => identity.usage(data),
  progression,
  sound: audio.play,
  unlock: audio.unlock,
  syncMusic: audio.sync,
  input,
  board,
  restartClock: () => loop.restart(),
})
const translate = createTranslator({
  touch,
  identity,
  updates,
  news,
  sound: audio,
  session,
})
setupLanguages({
  storage: local,
  onChange: () => {
    if (run.mounted()) art.resetSprites()
    translate()
    show('menu')
    audio.play('action')
  },
})
setupShop(profile, () => {
  progression.saveProfile()
  menu.syncOptions()
  audio.unlock()
  audio.play('bonus')
})
audio.listen()
run.bind()
$('#saveError').hidden = !session.invalidSave
translate()
show('menu')
identity.start(() => {
  if (screen.state === 'menu' && !document.querySelector('dialog[open]'))
    news.start(duo.openInvitation)
  else duo.openInvitation()
})
loop.start()
if (hosted)
  startOnlineSync({
    session,
    online,
    identity,
    updates,
    isMenu: () => screen.state === 'menu',
    refresh: () => menu.refresh(),
  })
