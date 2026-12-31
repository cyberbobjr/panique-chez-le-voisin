import { onRequest as dashboard } from '../functions/pilotage/[[path]].ts'
import { onRequest as room } from '../functions/api/room.ts'
import { handle } from '../server/cloudflare.ts'
export { Room } from '../duo/worker.ts'

// Local preview with the isolated D1 binding. Never expose the preview on the network.
export default {
  async fetch(request, env) {
    const { origin, pathname } = new URL(request.url)
    if (origin !== 'http://127.0.0.1:8793' || env.LOCAL_DEMO !== 'yes')
      return new Response(null, { status: 403 })
    if (pathname === '/pilotage' || pathname.startsWith('/pilotage/'))
      return dashboard({ request, env })
    if (pathname === '/api/room') return room({ request, env })
    if (pathname.startsWith('/api/')) return handle(request, env)
    return env.ASSETS.fetch(request)
  },
}
