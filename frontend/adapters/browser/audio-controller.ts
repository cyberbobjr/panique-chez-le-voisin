import { t } from './i18n.ts'
import type { Soundtrack, Track } from './music'
import type { ScreenState } from './screen-machine.ts'
import type { StoragePort } from '../../application/ports.ts'

export const muteKey = 'panique-muted'

type Chasing = { chased: boolean; hidden: boolean }

export type MusicSituation = {
  state: ScreenState
  paused: boolean
  game?: Chasing
}

export function musicTrack(state: ScreenState, game?: Chasing): Track {
  if (state === 'menu') return 'menu'
  return game?.chased && !game.hidden ? 'chase' : 'gameplay'
}

// The track to play now, or null for silence.
export function musicCue(
  situation: MusicSituation & { muted: boolean; hidden: boolean },
): Track | null {
  const { muted, hidden, state, paused, game } = situation
  if (
    muted ||
    hidden ||
    state === 'pause' ||
    state === 'end' ||
    (state === 'play' && paused)
  )
    return null
  return musicTrack(state, game)
}

export type AudioPorts = {
  storage: StoragePort
  button: HTMLElement
  situation: () => MusicSituation
  hidden: () => boolean
  createContext: () => AudioContext
  createSoundtrack: (context: AudioContext) => Soundtrack
  playEffect: (context: AudioContext, name: string) => void
}

// Web Audio is created on the first user gesture and the game stays silent without it.
export function createAudio(ports: AudioPorts) {
  let muted = ports.storage.read(muteKey) === '1'
  let context: AudioContext | undefined
  let music: Soundtrack | undefined
  function sync() {
    if (!music) return
    music.select(
      musicCue({ muted, hidden: ports.hidden(), ...ports.situation() }),
    )
  }
  function unlock() {
    if (muted) return
    try {
      context ??= ports.createContext()
      music ??= ports.createSoundtrack(context)
      // A refused resume (autoplay policy) is retried on the next tap, since the state stays suspended.
      if (context.state !== 'running') void context.resume().catch(() => {})
      sync()
    } catch {
      // Without Web Audio the game stays playable in silence.
    }
  }
  function play(name: string) {
    if (context && !muted && !ports.hidden())
      ports.playEffect(context, name)
  }
  function updateButton() {
    ports.button.textContent = muted ? '🔇' : '🔊'
    ports.button.ariaLabel = muted ? t('sound.enable') : t('sound.mute')
  }
  ports.button.onclick = () => {
    muted = !muted
    ports.storage.write(muteKey, muted ? '1' : null)
    updateButton()
    if (muted) sync()
    else unlock()
    play('action')
  }
  // A tap anywhere unlocks audio, including on mobile Safari, except on the sound and start buttons.
  function activate(event: Event) {
    if (event.target instanceof Element && event.target.closest('#sound,#go'))
      return
    if (!context || context.state !== 'running') unlock()
  }
  return {
    sync,
    unlock,
    play,
    updateButton,
    listen() {
      document.addEventListener('pointerup', activate, true)
      document.addEventListener('keydown', activate, true)
      document.addEventListener('click', activate, true)
    },
  }
}
