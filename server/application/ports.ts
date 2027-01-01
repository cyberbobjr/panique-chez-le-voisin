import type { Identity } from '../../shared/domain/identity.ts'
import type { Rules } from '../../shared/domain/rules.ts'
import type { Usage } from '../../shared/application/usage.ts'

export type Operator = { role: 'admin' | 'reader'; actor: string }
export interface AccessPort {
  authorize(request: Request): Promise<Operator | null>
}

export interface SettingsPort {
  read(): Promise<{ revision: number; rules: unknown }>
  publish(rules: Rules, revision: number, actor: string): Promise<boolean>
}
export type ProfileQuery = { search: string; days: number; page: number }
export type Moderation = {
  id: string
  alias: string
  action: 'suspend' | 'restore' | 'delete'
}
type UsageTotal = Pick<Usage, 'mode' | 'event'> & { total: number }
export type ProfilePage = {
  profiles: { id: string; alias: string; expiry: string; suspended: number }[]
  stats: (UsageTotal & { player_id: string })[]
  total: number
}
export interface ProfilesPort {
  reserve(identity: Identity, proof: string): Promise<boolean>
  remove(proof: string): Promise<void>
  availability(
    alias: string,
    proof: string,
  ): Promise<{ available: boolean; owned: boolean; suspended: boolean }>
  list(query: ProfileQuery): Promise<ProfilePage>
  moderate(actor: string, change: Moderation): Promise<boolean>
}
export type Overview = {
  stats: (UsageTotal & { day: string })[]
  profiles: number
  history: { revision: number; updated: string }[]
}
export interface UsagePort {
  record(data: Usage, proof: string | null): Promise<void>
  overview(): Promise<Overview>
}
export interface Repositories {
  settings: SettingsPort
  profiles: ProfilesPort
  usage: UsagePort
}
export type FailureEntry = { method: string; pathname: string; name: string }
export interface LogPort {
  failure(entry: FailureEntry): void
}
