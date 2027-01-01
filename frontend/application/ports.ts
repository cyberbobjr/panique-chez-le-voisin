import type { Input, PlayStyle } from '../../shared/domain/duo.ts'
import type { Identity } from '../../shared/domain/identity.ts'
import type { Usage } from '../../shared/application/usage.ts'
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
export type RoomCommand =
  | 'begin'
  | 'input'
  | 'pause'
  | 'resume'
  | 'leave'
  | 'rematch'
export type RoomCreate = { style: PlayStyle; mode: number }
// The room transport as the session drives it. Timers and sockets stay behind it.
export interface RoomPort {
  connect(room: string, create?: RoomCreate): boolean
  adopt(room: string, token: string): void
  linked(): boolean
  send(command: RoomCommand, match: string, fields?: Input): void
  rejoin(windowMs: number): void
  unlink(): void
  forget(): void
}
