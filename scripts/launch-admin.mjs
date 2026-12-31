import { createServer } from 'node:http'
import { spawn } from 'node:child_process'
import { cachedTraffic } from './traffic.mjs'
import manifest from '../package.json' with { type: 'json' }

const read = cachedTraffic()
// A fixed, read-only loopback endpoint for the local Wrangler runtime, with no user-settable upstream.
const service = createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('Content-Type', 'application/json')
  const match = req.url.match(/^\/traffic\/(1|7|30)$/)
  if (
    !match ||
    req.method !== 'GET' ||
    req.headers.host !== '127.0.0.1:' + service.address().port ||
    req.headers['x-raton-admin'] !== 'local' ||
    req.headers.origin
  ) {
    res.writeHead(403).end('{}')
    return
  }
  try {
    res.end(JSON.stringify(await read(Number(match[1]))))
  } catch {
    res.writeHead(503).end('{}')
  }
})
service.listen(0, '127.0.0.1', () => {
  const [bin, ...args] = manifest.scripts['admin:runtime'].split(' ')
  const runtime = spawn(
    bin,
    [...args, '--var', 'TRAFFIC_PORT:' + service.address().port],
    { stdio: 'inherit' },
  )
  runtime.once('exit', (code) => {
    service.close()
    process.exitCode = code ?? 0
  })
  for (const signal of ['SIGINT', 'SIGTERM'])
    process.once(signal, () => runtime.kill('SIGTERM'))
})
