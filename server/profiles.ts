import type { D1Database } from '@cloudflare/workers-types'
import { validAlias } from '../frontend/domain/identity.ts'

export async function listProfiles(db: D1Database, params: URLSearchParams) {
  const search = (params.get('q') ?? '').trim()
  const days = Number(params.get('days') ?? 7)
  const page = Number(params.get('page') ?? 0)
  if (
    search.length > 32 ||
    ![1, 7, 30].includes(days) ||
    !Number.isInteger(page) ||
    page < 0 ||
    page > 1280
  )
    return null
  const filter = 'expires>unixepoch() AND instr(lower(alias),lower(?))>0'
  const entries = `SELECT id,alias,date(expires,'unixepoch') AS expiry,
    EXISTS(SELECT 1 FROM suspended_players WHERE player_id=players.id) AS suspended
    FROM players WHERE ${filter} ORDER BY alias LIMIT 20 OFFSET ?`
  const [profiles, stats, count] = await db.batch([
    db.prepare(entries).bind(search, page * 20),
    db
      .prepare(
        `WITH visible AS (${entries})
      SELECT player_id, mode, event, sum(total) AS total FROM player_usage
      WHERE player_id IN (SELECT id FROM visible) AND day>=date('now',?)
      GROUP BY player_id,mode,event`,
      )
      .bind(search, page * 20, '-' + (days - 1) + ' days'),
    db
      .prepare('SELECT count(*) AS total FROM players WHERE ' + filter)
      .bind(search),
  ])
  return {
    profiles: profiles.results,
    stats: stats.results,
    total: (count.results[0] as { total: number }).total,
  }
}

export async function moderate(db: D1Database, actor: string, body: unknown) {
  const { id, alias, action } = (body ?? {}) as Record<string, unknown>
  if (
    typeof id !== 'string' ||
    id.length !== 36 ||
    !validAlias(alias) ||
    (action !== 'suspend' && action !== 'restore' && action !== 'delete')
  )
    return 400
  // Check both keys in the transaction so a stale tab cannot moderate a renamed profile.
  const target =
    'SELECT id FROM players WHERE id=? AND alias=? AND expires>unixepoch()'
  const sql = {
    suspend: 'INSERT OR IGNORE INTO suspended_players ' + target,
    restore: `DELETE FROM suspended_players WHERE player_id IN (${target})`,
    delete: `DELETE FROM players WHERE id IN (${target})`,
  }
  const condition =
    action === 'delete'
      ? ''
      : action === 'restore'
        ? ' AND id IN (SELECT player_id FROM suspended_players)'
        : ' AND id NOT IN (SELECT player_id FROM suspended_players)'
  const [, result] = await db.batch([
    db
      .prepare(
        `INSERT INTO moderation(player_id,actor,action)
    SELECT id,?,? FROM (${target}${condition})`,
      )
      .bind(actor, action, id, alias),
    db.prepare(sql[action]).bind(id, alias),
    db.prepare(
      "DELETE FROM moderation WHERE updated<datetime('now','-90 days')",
    ),
  ])
  return result.meta.changes ? 200 : 409
}
