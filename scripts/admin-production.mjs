import { onRequest } from '../functions/pilotage/[[path]].ts'

export default {
  async fetch(request, env) {
    const { origin, pathname } = new URL(request.url)
    if (origin !== 'http://127.0.0.1:8794' || env.LOCAL_PROD_ADMIN !== 'yes')
      return new Response(null, { status: 403 })
    if (pathname === '/')
      return Response.redirect('https://raton.promptima.app/', 302)
    if (pathname === '/pilotage/traffic') {
      const days = new URL(request.url).searchParams.get('days')
      if (
        request.method !== 'GET' ||
        !['1', '7', '30'].includes(days) ||
        !/^\d{1,5}$/.test(env.TRAFFIC_PORT) ||
        request.headers.get('sec-fetch-site') === 'cross-site'
      )
        return new Response(null, { status: 403 })
      try {
        const response = await fetch(
          'http://127.0.0.1:' + env.TRAFFIC_PORT + '/traffic/' + days,
          { headers: { 'X-Raton-Admin': 'local' }, redirect: 'manual' },
        )
        if (!response.ok) throw Error()
        return Response.json(await response.json(), {
          headers: { 'Cache-Control': 'no-store' },
        })
      } catch {
        return new Response(null, { status: 503 })
      }
    }
    if (!['/pilotage', '/pilotage/', '/pilotage/data'].includes(pathname))
      return new Response(null, { status: 404 })
    return onRequest({ request, env })
  },
}
