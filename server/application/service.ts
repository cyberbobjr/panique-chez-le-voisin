import { defaults, validRules, between } from '../../frontend/domain/rules.ts'
import { validAlias } from '../../frontend/domain/identity.ts'
import type { Usage } from '../../frontend/application/ports.ts'
import type { SettingsPort, ProfilesPort, Moderation } from './ports.ts'

export async function settings(port: SettingsPort) {
  const row = await port.read()
  const rules = row.rules === null ? defaults : row.rules
  if (!validRules(rules)) throw Error('Invalid configuration')
  return { rules, revision: row.revision }
}
export function usage(value: unknown): value is Usage {
  const body = value as Usage
  return (
    between(body?.mode, 0, 9) &&
    ['start', 'resume', 'win', 'caught', 'timeout'].includes(body.event) &&
    (body.guest === undefined ||
      (body.guest === true && body.mode >= 4 && body.mode !== 8)) &&
    Object.keys(body).length === (body.guest ? 3 : 2)
  )
}
export async function listProfiles(
  port: ProfilesPort,
  query: { q: string | null; days: string | null; page: string | null },
) {
  const search = (query.q ?? '').trim()
  const days = Number(query.days ?? 7)
  const page = Number(query.page ?? 0)
  if (
    search.length > 32 ||
    ![1, 7, 30].includes(days) ||
    !Number.isInteger(page) ||
    page < 0 ||
    page > 1280
  )
    return null

  return port.list({ search, days, page })
}
export function validModeration(body: unknown): body is Moderation {
  const { id, alias, action } = (body ?? {}) as Record<string, unknown>
  return (
    typeof id === 'string' &&
    id.length === 36 &&
    validAlias(alias) &&
    (action === 'suspend' || action === 'restore' || action === 'delete')
  )
}
