import type { D1Database } from '@cloudflare/workers-types'
import { between, defaults, validRules } from '../frontend/domain/rules.ts'
import { validAlias, validIdentity } from '../frontend/domain/identity.ts'
import { listProfiles, moderate } from './profiles.ts'
import { authorize } from './access.ts'
import type { Access } from './access.ts'

export interface Env extends Access {
  DB: D1Database
  ONLINE_ENABLED?: string
}
const headers = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
}
const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers })
const error = (status: number) => json({ error: status }, status)

export async function settings(db: D1Database) {
  const row = await db
    .prepare('SELECT revision, rules FROM settings WHERE id=1')
    .first<{ revision: number; rules: string | null }>()
  if (!row) throw Error('Missing configuration')
  const rules = row.rules === null ? defaults : JSON.parse(row.rules)
  if (!validRules(rules)) throw Error('Invalid configuration')
  return { rules, revision: row.revision }
}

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

async function player(request: Request, db: D1Database, body: unknown) {
  const hash = await proof(request)
  if (!hash) return error(401)
  if (request.method === 'DELETE') {
    await db.prepare('DELETE FROM players WHERE proof=?').bind(hash).run()
    return json({ ok: true })
  }
  if (request.method !== 'PUT' || !validIdentity(body)) return error(400)
  // Unique keys serialize simultaneous claims. Retry with the same secret is idempotent.
  try {
    const [, reservation] = await db.batch([
      db.prepare('DELETE FROM players WHERE expires <= unixepoch()'),
      db
        .prepare(
          `INSERT INTO players(id,proof,alias,avatar,expires) VALUES (?, ?, ?, ?, unixepoch('now','+90 days'))
        ON CONFLICT(proof) DO UPDATE SET alias=excluded.alias, avatar=excluded.avatar, expires=excluded.expires
        WHERE NOT EXISTS(SELECT 1 FROM suspended_players WHERE player_id=players.id)`,
        )
        .bind(crypto.randomUUID(), hash, body.alias, body.avatar),
    ])
    return reservation.meta.changes ? json({ ok: true }) : error(409)
  } catch (e) {
    if (String(e).includes('UNIQUE constraint failed: players.alias'))
      return error(409)
    throw e
  }
}

async function dashboard(request: Request, env: Env, body: unknown) {
  const user = await authorize(request, env)
  if (!user) return error(403)
  const db = env.DB
  const params = new URL(request.url).searchParams
  if (params.get('view') === 'players') {
    if (request.method === 'GET') {
      const data = await listProfiles(db, params)
      return data ? json({ ...data, role: user.role }) : error(400)
    }
    if (request.method !== 'POST' || user.role !== 'admin') return error(403)
    const result = await moderate(db, user.actor, body)
    return result === 200 ? json({ ok: true }) : error(result)
  }
  if (request.method === 'GET') {
    const [stats, profiles, log] = await db.batch([
      db.prepare(
        "SELECT * FROM usage_daily WHERE day >= date('now','-29 days') ORDER BY day DESC",
      ),
      db.prepare(
        'SELECT count(*) AS total FROM players WHERE expires>unixepoch() AND id NOT IN (SELECT player_id FROM suspended_players)',
      ),
      db.prepare(
        'SELECT revision, updated FROM changes ORDER BY revision DESC LIMIT 5',
      ),
    ])
    return json({
      ...(await settings(db)),
      role: user.role,
      stats: stats.results,
      profiles: (profiles.results[0] as { total: number }).total,
      history: log.results,
    })
  }
  if (request.method !== 'PUT' || user.role !== 'admin') return error(403)
  const data = body as { revision?: number; rules?: unknown }
  if (!validRules(data?.rules) || !Number.isSafeInteger(data.revision))
    return error(400)
  const result = await db
    .prepare(
      `UPDATE settings SET rules=?, revision=revision+1, actor=?, updated=datetime('now')
    WHERE id=1 AND revision=?`,
    )
    .bind(JSON.stringify(data.rules), user.actor, data.revision!)
    .run()
  return result.meta.changes ? json({ ok: true }) : error(409)
}

export async function handle(request: Request, env: Env) {
  const { origin, pathname } = new URL(request.url)
  const db = env.DB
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
      return await dashboard(request, env, body)
    if (pathname === '/api/rules' && method === 'GET')
      return json((await settings(db)).rules)
    if (env.ONLINE_ENABLED !== 'yes') return error(503)
    if (pathname === '/api/usage' && method === 'POST') {
      if (
        !between(body?.mode, 0, 7) ||
        !['start', 'resume', 'win', 'caught', 'timeout'].includes(body.event) ||
        (body.guest !== undefined && (body.guest !== true || body.mode < 4)) ||
        Object.keys(body).length !== (body.guest ? 3 : 2)
      )
        return error(400)
      const hash = await proof(request)
      if (body.guest && !hash) return error(401)
      const statements = []
      if (!body.guest)
        statements.push(
          db
            .prepare(
              `INSERT INTO usage_daily VALUES (date('now'),?,?,1)
          ON CONFLICT(day,mode,event) DO UPDATE SET total=total+1`,
            )
            .bind(body.mode, body.event),
          db.prepare(
            "DELETE FROM usage_daily WHERE day < date('now','-29 days')",
          ),
        )
      if (hash)
        statements.push(
          db
            .prepare(
              `INSERT INTO player_usage(player_id,day,mode,event,total)
      SELECT id,date('now'),?,?,1 FROM players WHERE proof=? AND expires>unixepoch()
        AND NOT EXISTS(SELECT 1 FROM suspended_players WHERE player_id=players.id)
      ON CONFLICT(player_id,day,mode,event) DO UPDATE SET total=total+1`,
            )
            .bind(body.mode, body.event, hash),
        )
      statements.push(
        db.prepare(
          "DELETE FROM player_usage WHERE day < date('now','-29 days')",
        ),
        db.prepare('DELETE FROM players WHERE expires<=unixepoch()'),
      )
      await db.batch(statements)
      return json({ ok: true })
    }
    if (pathname === '/api/availability' && method === 'POST') {
      if (!validAlias(body?.alias)) return error(400)
      const hash = (await proof(request)) || ''
      const state = await db
        .prepare(
          `SELECT
        EXISTS(SELECT 1 FROM players WHERE alias=?1 AND proof<>?2 AND expires>unixepoch()) AS taken,
        EXISTS(SELECT 1 FROM players WHERE alias=?1 AND proof=?2 AND expires>unixepoch()) AS owned,
        EXISTS(SELECT 1 FROM players JOIN suspended_players ON player_id=id WHERE proof=?2 AND expires>unixepoch()) AS suspended`,
        )
        .bind(body.alias, hash)
        .first()
      if (!state) return error(503)
      return json({
        available: !state.taken,
        owned: !!state.owned,
        suspended: !!state.suspended,
      })
    }
    if (pathname === '/api/player') return await player(request, db, body)
    return error(404)
  } catch {
    return error(503)
  }
}
