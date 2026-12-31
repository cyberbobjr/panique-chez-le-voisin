import { settings } from '../../server/cloudflare.ts'
import type { Env } from '../../server/cloudflare.ts'
import type { DurableObjectNamespace } from '@cloudflare/workers-types'

export async function onRequest({
  request,
  env,
}: {
  request: Request
  env: Env & { ROOMS?: DurableObjectNamespace }
}) {
  const url = new URL(request.url)
  const code = url.searchParams.get('room') || ''
  if (!env.ROOMS || env.ONLINE_ENABLED !== 'yes')
    return new Response(null, { status: 503 })
  if (
    request.method !== 'GET' ||
    request.headers.get('Upgrade')?.toLowerCase() !== 'websocket' ||
    request.headers.get('Origin') !== url.origin ||
    !/^[A-Z2-9]{6}$/.test(code)
  )
    return new Response(null, { status: 403 })
  const headers = new Headers()
  headers.set('Upgrade', 'websocket')
  headers.set(
    'Sec-WebSocket-Protocol',
    request.headers.get('Sec-WebSocket-Protocol') || '',
  )
  if (url.searchParams.has('create'))
    headers.set('X-Game-Rules', JSON.stringify((await settings(env.DB)).rules))
  const id = env.ROOMS.idFromName(code)
  return env.ROOMS.get(id).fetch(url.href, { headers })
}
