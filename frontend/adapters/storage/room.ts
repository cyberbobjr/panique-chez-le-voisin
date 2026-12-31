// A seat belongs to one tab. A reload may recover it, a new tab must join.
const key = 'panique-room-v2'
export const roomTicket = {
  read() {
    try {
      const data = JSON.parse(sessionStorage.getItem(key) ?? 'null')
      if (
        data &&
        /^[A-Z2-9]{6}$/.test(data.room) &&
        /^[0-9a-f]{32}$/.test(data.token) &&
        data.expires > Date.now()
      )
        return { room: String(data.room), token: String(data.token) }
    } catch {
      /* Private browsing can disable session storage. */
    }
  },
  keep(room: string, token: string) {
    try {
      sessionStorage.setItem(
        key,
        JSON.stringify({ room, token, expires: Date.now() + 360000 }),
      )
    } catch {
      /* Reconnection still works until the page closes. */
    }
  },
  clear() {
    try {
      sessionStorage.removeItem(key)
    } catch {
      /* No stored ticket. */
    }
  },
}
