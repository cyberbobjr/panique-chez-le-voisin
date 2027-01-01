import { validRules } from '../shared/domain/rules.ts'
import { validAlias, validIdentity } from '../shared/domain/identity.ts'
import {
  readSettings,
  listProfiles,
  validModeration,
  isUsage,
} from './application/service.ts'
import type {
  Repositories,
  ProfilesPort,
  AccessPort,
  LogPort,
} from './application/ports.ts'

export interface Dependencies extends Repositories, AccessPort {
  online: boolean
  log: LogPort
}
const routes = new Set([
  '/pilotage/data',
  '/api/rules',
  '/api/usage',
  '/api/availability',
  '/api/player',
])
const headers = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
}
const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers })
const error = (status: number) => json({ error: status }, status)

async function proof(request: Request) {
  const token = request.headers
    .get('Authorization')
    ?.match(/^Bearer ([0-9a-f]{64})$/)?.[1]
  if (!token) return null
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(token),
  )
  return Array.from(new Uint8Array(digest), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('')
}

async function player(request: Request, profiles: ProfilesPort, body: unknown) {
  const hash = await proof(request)
  if (!hash) return error(401)
  if (request.method === 'DELETE') {
    await profiles.remove(hash)
    return json({ ok: true })
  }
  if (request.method !== 'PUT' || !validIdentity(body)) return error(400)

  return (await profiles.reserve(body, hash)) ? json({ ok: true }) : error(409)
}

async function dashboard(request: Request, ports: Dependencies, body: unknown) {
  const user = await ports.authorize(request)
  if (!user) return error(403)

  const params = new URL(request.url).searchParams
  if (params.get('view') === 'players') {
    if (request.method === 'GET') {
      const data = await listProfiles(ports.profiles, {
        q: params.get('q'),
        days: params.get('days'),
        page: params.get('page'),
      })
      return data ? json({ ...data, role: user.role }) : error(400)
    }
    if (request.method !== 'POST' || user.role !== 'admin') return error(403)
    if (!validModeration(body)) return error(400)
    return (await ports.profiles.moderate(user.actor, body))
      ? json({ ok: true })
      : error(409)
  }
  if (request.method === 'GET') {
    return json({
      ...(await readSettings(ports.settings)),
      role: user.role,
      ...(await ports.usage.overview()),
    })
  }
  if (request.method !== 'PUT' || user.role !== 'admin') return error(403)
  const data = body as { revision?: number; rules?: unknown }
  if (
    !validRules(data?.rules) ||
    typeof data.revision !== 'number' ||
    !Number.isSafeInteger(data.revision)
  )
    return error(400)

  return (await ports.settings.publish(data.rules, data.revision, user.actor))
    ? json({ ok: true })
    : error(409)
}
export async function handle(request: Request, ports: Dependencies) {
  const { origin, pathname } = new URL(request.url)

  const method = request.method
  try {
    let body
    if (method !== 'GET') {
      if (
        request.headers.get('origin') !== origin ||
        request.headers.get('content-type') !== 'application/json'
      )
        return error(403)
      if (Number(request.headers.get('content-length')) > 8192)
        return error(413)
      try {
        const raw = await request.text()
        if (raw.length > 8192) return error(413)
        body = JSON.parse(raw)
      } catch {
        return error(400)
      }
    }
    if (pathname === '/pilotage/data')
      return await dashboard(request, ports, body)
    if (pathname === '/api/rules' && method === 'GET')
      return json((await readSettings(ports.settings)).rules)
    if (!ports.online) return error(503)
    if (pathname === '/api/usage' && method === 'POST') {
      if (!isUsage(body)) return error(400)
      const hash = await proof(request)
      if (body.guest && !hash) return error(401)
      await ports.usage.record(body, hash)
      return json({ ok: true })
    }
    if (pathname === '/api/availability' && method === 'POST') {
      if (!validAlias(body?.alias)) return error(400)
      return json(
        await ports.profiles.availability(
          body.alias,
          (await proof(request)) || '',
        ),
      )
    }
    if (pathname === '/api/player')
      return await player(request, ports.profiles, body)
    return error(404)
  } catch (cause) {
    // Only the error name is logged: messages may echo aliases, tokens or SQL parameters.
    ports.log.failure({
      method,
      pathname: routes.has(pathname) ? pathname : 'other',
      name: cause instanceof Error ? cause.name : typeof cause,
    })
    return error(503)
  }
}
