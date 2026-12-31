import { authorize } from '../../server/access.ts'
import { handle } from '../../server/cloudflare.ts'
import type { Env } from '../../server/cloudflare.ts'
import html from '../../server/dashboard.generated.ts'

export async function onRequest({
  request,
  env,
}: {
  request: Request
  env: Env
}) {
  const { pathname } = new URL(request.url)
  if (pathname === '/pilotage/data') return handle(request, env)
  if (request.method !== 'GET' || !(await authorize(request, env)))
    return new Response('403', {
      status: 403,
      headers: { 'Cache-Control': 'no-store' },
    })
  return new Response(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Security-Policy':
        "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; img-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
    },
  })
}
