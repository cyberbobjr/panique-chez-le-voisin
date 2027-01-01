import type { Game } from '../../../shared/domain/game'
import type { Art } from './art'
import type { lobby } from './lobby'
import { walkPace, type Vector } from './input-controller'

type Duo = ReturnType<typeof lobby>

export type PlayPorts = {
  game: () => Game
  duo: Duo
  input: { intent(): Vector; sneaking(): boolean; clearKeys(): void; release(): void }
  board: { followsPlayer(): boolean; track(): void }
  audio: { sync(): void; play(name: string): void }
  draw: Art['draw']
  hud: () => void
  checkpoint: () => void
  finish: () => void
}

const autosaveSeconds = 5

// One frame of a running game: solo house or duo room. Solo saves every few seconds.
export function createPlayFrame(ports: PlayPorts) {
  const { duo, input, board, audio, draw, hud, checkpoint, finish } = ports
  let frames = 0,
    fps = 0,
    sampleStart = 0,
    nextHud = 0,
    nextSave = 0
  function stepDuo(now: number, dt: number, x: number, y: number) {
    const game = ports.game()
    if (duo.paused) {
      input.clearKeys()
      input.release()
    }
    const pace = walkPace(input.sneaking(), x, y)
    duo.input(x * pace, y * pace)
    if (!duo.paused && !duo.captured && dt > 0)
      game.predict(x * pace, y * pace, Math.min(dt, 0.033))
    draw(game, duo.other, duo.seat, duo.captured)
    if (board.followsPlayer()) board.track()
    if (now >= nextHud) {
      hud()
      nextHud = now + 50
      audio.sync()
    }
  }
  function stepSolo(now: number, dt: number, x: number, y: number) {
    const game = ports.game()
    const before = Math.ceil(game.time)
    while (dt > 0) {
      const pace = walkPace(input.sneaking(), x, y)
      game.tick(Math.min(dt, 1 / 60), x * pace, y * pace)
      dt -= 1 / 60
    }
    if (Math.ceil(game.time) < before && game.time <= 10) audio.play('tick')
    draw(game)
    if (board.followsPlayer()) board.track()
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
        nextSave = now + autosaveSeconds * 1000
      }
      audio.sync()
    }
  }
  return {
    step(now: number, dt: number) {
      const intent = input.intent()
      if (ports.duo.active) stepDuo(now, dt, intent.x, intent.y)
      else stepSolo(now, dt, intent.x, intent.y)
    },
    fps: () => fps,
    resetSampling() {
      frames = fps = sampleStart = nextHud = 0
    },
    // The next frame autosaves, used after rewards and purchases.
    requestSave() {
      nextSave = 0
    },
  }
}
