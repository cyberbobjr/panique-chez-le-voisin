import { RoomSession, type RoomUi } from '../../application/room-session.ts'
import type { Usage } from '../../../shared/application/usage.ts'
import type { Game } from '../../../shared/domain/game'
import type { Profile } from '../../../shared/domain/profile'
import type { Rules } from '../../../shared/domain/rules'
import { roomTicket } from '../storage/room'
import { RoomClient } from './room-client'
import { roomView } from './room-view'
import { hosted } from './online'

export type LobbyOptions = {
  play: (game: Game) => void
  home: () => void
  report: (data: Usage) => void
  progress: (g: Game) => void
  profile: Profile
  sound: (name: string) => void
  records: (night: boolean) => number[]
  lastTheme: () => number
  settings: () => Rules
  pay: (match: string, seat: number, earned: number) => void
}

// Wires the room link, the session and the lobby view together. The session
// decides, the client talks to the room, the view draws and the host
// receives the house.
export function lobby({
  play,
  home,
  report,
  progress,
  profile,
  sound,
  records,
  lastTheme,
  settings,
  pay,
}: LobbyOptions) {
  const invite = location.hash.match(/^#duo=([A-Z2-9]{6})$/)
  let session!: RoomSession
  const view = roomView({
    session: () => session,
    profile,
    records,
    settings,
  })
  const client = new RoomClient({
    base: location.href,
    socket: (url, protocols) => new WebSocket(url, protocols),
    clock: {
      now: () => Date.now(),
      setTimeout: (fn, ms) => window.setTimeout(fn, ms),
      clearTimeout: (id) => window.clearTimeout(id),
      setInterval: (fn, ms) => window.setInterval(fn, ms),
      clearInterval: (id) => window.clearInterval(id),
    },
    online: () => navigator.onLine,
    profile: () => profile,
    lastTheme,
    ticket: roomTicket,
    renewable: () => session.style === 'duel' && session.admitted,
    events: {
      message: (msg, rejoining) => session.message(msg, rejoining),
      interrupted: () => session.interrupted(),
      closed: (code) => session.closed(code),
      expired: () => session.expired(),
    },
  })
  const route = (effect: RoomUi) => {
    switch (effect.kind) {
      case 'play':
        return play(effect.game)
      case 'home':
        return home()
      case 'progress':
        return progress(effect.game)
      case 'sound':
        return sound(effect.name)
      case 'usage':
        return report(effect.data)
      case 'pay':
        return pay(effect.match, effect.seat, effect.earned)
      default:
        return view.apply(effect)
    }
  }
  session = new RoomSession({
    port: client,
    env: {
      panelOpen: () => view.isOpen(),
      hidden: () => document.hidden,
      now: () => performance.now(),
    },
    ui: route,
  })
  view.bind()
  view.showDuo()
  window.addEventListener('offline', () => {
    view.showDuo()
    client.offline()
  })
  window.addEventListener('online', () => {
    view.showDuo()
    client.online()
  })
  return {
    openInvitation() {
      if (!hosted) return
      if (!invite) {
        const saved = roomTicket.read()
        if (saved) {
          session.open()
          session.restore(saved.room, saved.token)
        }
        return
      }
      history.replaceState(null, '', '/')
      view.setCode(invite[1])
      session.open()
    },
    get duel() {
      return session.duel
    },
    get active() {
      return session.active
    },
    get other() {
      return session.other
    },
    get seat() {
      return session.seat
    },
    get captured() {
      return session.captured
    },
    get paused() {
      return view.isOpen() || session.introducing
    },
    get rescue() {
      return session.rescue
    },
    pause() {
      session.pause()
    },
    input(x: number, y: number, action = false) {
      session.input(x, y, action)
    },
  }
}
