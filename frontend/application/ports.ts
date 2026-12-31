import type { Identity } from '../domain/identity.ts'
export type Usage = {
  mode: number
  guest?: true
  event: 'start' | 'resume' | 'win' | 'caught' | 'timeout'
}
export interface OnlinePort {
  rules(): Promise<unknown>
  usage(data: Usage, token?: string): Promise<void>
  available(
    alias: string,
    token?: string,
  ): Promise<{ available: boolean; owned: boolean; suspended: boolean }>
  publish(profile: Identity, token: string): Promise<boolean>
  remove(token: string): Promise<void>
}
export interface StoragePort {
  read(key: string): string | null
  write(key: string, value: string | null): boolean
}
export interface PlayerIdentity {
  alias: string
}
export interface ScoreEntry {
  player: PlayerIdentity
  mode: number
  night: boolean
  points: number
  house: number
  version: string
}
export interface LeaderboardPort {
  submit(entry: ScoreEntry, runId: string): Promise<void>
  leaders(mode: number, night: boolean): Promise<readonly ScoreEntry[]>
}
