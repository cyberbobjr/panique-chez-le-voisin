import type { Fetcher } from '@cloudflare/workers-types'

// Independent counters for game events, names and invitations. No IP stored in D1.
export async function onRequest({
  request,
  env,
  next,
}: {
  request: Request
  env: { GUARD?: Fetcher }
  next: () => Promise<Response>
}) {
  const { pathname, protocol, hostname } = new URL(request.url)
  if (protocol !== 'https:') {
    if (hostname === '127.0.0.1' || hostname === 'localhost') return next()
    return new Response(null, { status: 403 })
  }
  if (request.method === 'GET' && pathname === '/api/rules') return next()
  if (!env.GUARD) return new Response(null, { status: 503 })
  const scope =
    pathname === '/api/room'
      ? 'room'
      : pathname === '/api/usage'
        ? 'usage'
        : 'alias'
  const result = await env.GUARD.fetch('https://internal/' + scope, {
    headers: {
      'X-Client': request.headers.get('CF-Connecting-IP') || 'unknown',
    },
  })
  if (!result.ok)
    return new Response(null, {
      status: result.status,
      headers: { 'Retry-After': '60' },
    })
  return next()
}
