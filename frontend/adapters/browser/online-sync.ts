import type { OnlinePort } from '../../application/ports.ts'
import type { Session } from '../../application/session.ts'

export type OnlineSyncPorts = {
  session: Session
  online: OnlinePort
  identity: { retry(): void }
  updates: { watch(): Promise<void> }
  isMenu: () => boolean
  refresh: () => void
}

// Keeps the configuration and the player's identity fresh while the menu is open, and watches for a new release.
export function startOnlineSync({ session, online, identity, updates, isMenu, refresh }: OnlineSyncPorts) {
  let loading = false
  async function sync() {
    if (loading) return
    loading = true
    if ((await session.configuration.refresh(online)) && isMenu()) refresh()
    loading = false
  }
  void sync()
  window.addEventListener('online', sync)
  window.addEventListener('focus', sync)
  setInterval(() => {
    if (!document.hidden && isMenu()) {
      void sync()
      identity.retry()
    }
  }, 60000)
  // Without a registered service worker, the version button keeps its plain label.
  if ('serviceWorker' in navigator && import.meta.env.PROD)
    void updates.watch().catch(() => {})
}
