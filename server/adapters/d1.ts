import type { D1Database } from '@cloudflare/workers-types'
import type {
  Repositories,
  ProfilePage,
  Overview,
} from '../application/ports.ts'

// Extra filter per moderation action: restore targets suspended players, suspend targets active ones.
function suspendedCondition(action: string) {
  if (action === 'delete') return ''
  if (action === 'restore') {
    return ' AND id IN (SELECT player_id FROM suspended_players)'
  }
  return ' AND id NOT IN (SELECT player_id FROM suspended_players)'
}

export function d1Repositories(db: D1Database): Repositories {
  return {
    settings: {
      async read() {
        const row = await db
          .prepare('SELECT revision, rules FROM settings WHERE id=1')
          .first<{ revision: number; rules: string | null }>()
        if (!row) throw Error('Missing configuration')

        return {
          revision: row.revision,
          rules:
            row.rules === null ? null : (JSON.parse(row.rules) ?? undefined),
        }
      },
      async publish(rules, revision, actor) {
        const result = await db
          .prepare(
            `UPDATE settings SET rules=?, revision=revision+1, actor=?, updated=datetime('now')
    WHERE id=1 AND revision=?`,
          )
          .bind(JSON.stringify(rules), actor, revision)
          .run()

        return !!result.meta.changes
      },
    },
    profiles: {
      async reserve(body, hash) {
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
          return !!reservation.meta.changes
        } catch (e) {
          if (String(e).includes('UNIQUE constraint failed: players.alias'))
            return false
          throw e
        }
      },
      async remove(hash) {
        await db.prepare('DELETE FROM players WHERE proof=?').bind(hash).run()
      },
      async availability(alias, hash) {
        const state = await db
          .prepare(
            `SELECT
        EXISTS(SELECT 1 FROM players WHERE alias=?1 AND proof<>?2 AND expires>unixepoch()) AS taken,
        EXISTS(SELECT 1 FROM players WHERE alias=?1 AND proof=?2 AND expires>unixepoch()) AS owned,
        EXISTS(SELECT 1 FROM players JOIN suspended_players ON player_id=id WHERE proof=?2 AND expires>unixepoch()) AS suspended`,
          )
          .bind(alias, hash)
          .first()
        if (!state) throw Error('Missing availability')
        return {
          available: !state.taken,
          owned: !!state.owned,
          suspended: !!state.suspended,
        }
      },
      async list({ search, page, days }) {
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
          profiles: profiles.results as ProfilePage['profiles'],
          stats: stats.results as ProfilePage['stats'],
          total: (count.results[0] as { total: number }).total,
        }
      },
      async moderate(actor, { id, alias, action }) {
        // Check both keys in the transaction so a stale tab cannot moderate a renamed profile.
        const target =
          'SELECT id FROM players WHERE id=? AND alias=? AND expires>unixepoch()'
        const sql = {
          suspend: 'INSERT OR IGNORE INTO suspended_players ' + target,
          restore: `DELETE FROM suspended_players WHERE player_id IN (${target})`,
          delete: `DELETE FROM players WHERE id IN (${target})`,
        }
        const condition = suspendedCondition(action)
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

        return !!result.meta.changes
      },
    },
    usage: {
      async overview() {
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

        return {
          stats: stats.results as Overview['stats'],
          profiles: (profiles.results[0] as { total: number }).total,
          history: log.results as Overview['history'],
        }
      },
      async record(body, hash) {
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
      },
    },
  }
}
