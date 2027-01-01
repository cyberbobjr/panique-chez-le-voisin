import type { D1Database } from '@cloudflare/workers-types'
import { authorize, type Access } from './access.ts'
import { d1Repositories } from './adapters/d1.ts'
import { handle as route } from './api.ts'
import { consoleLog } from './adapters/console-log.ts'
import { readSettings } from './application/service.ts'
export interface Env extends Access {
  DB: D1Database
  ONLINE_ENABLED?: string
}
export function handle(request: Request, env: Env) {
  return route(request, {
    ...d1Repositories(env.DB),
    online: env.ONLINE_ENABLED === 'yes',
    log: consoleLog,
    authorize: (request) => authorize(request, env),
  })
}
export function settings(db: D1Database) {
  return readSettings(d1Repositories(db).settings)
}
