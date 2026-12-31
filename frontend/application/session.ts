import { daily } from '../domain/mischief.ts'
import { Configuration } from './config.ts'
import { Game } from '../domain/game.ts'

import { Profile } from '../domain/profile.ts'
import type { StoragePort } from './ports.ts'
import { encode, decode } from './snapshot.ts'
const profileKey = 'panique-collection-v1'
const key = 'panique-run-v1'
export class Session {
  invalidSave = false
  readonly profile: Profile
  readonly configuration: Configuration
  private store: StoragePort
  private pending: Game | null = null
  constructor(store: StoragePort) {
    this.store = store
    this.configuration = new Configuration(store)
    this.profile = new Profile(store.read(profileKey))
    const raw = store.read(key)
    if (raw)
      try {
        this.pending = decode(raw)
      } catch {
        this.invalidSave = true
      }
  }
  saveProfile() {
    return this.store.write(profileKey, JSON.stringify(this.profile))
  }
  start(level: number) {
    const game = new Game(
      level,
      undefined,
      1,
      0,
      this.configuration.current,
      this.profile.previous,
    )
    game.feats.mission = daily(Date.now())
    game.theme = this.profile.theme
    game.night = this.profile.night
    game.animal = this.profile.animal
    game.costume = this.profile.equipped
    return game
  }
  // A meeting counts once per house, even for two owners of the same kind.
  // The client keeps these markers across packets and the solo save keeps them across reloads.
  encounter(game: Game) {
    if (game.started) return []
    game.started = true
    this.profile.previous = game.residents
    const discoveries = game.residents.filter(
      (k) => this.profile.album[k].met === 0,
    )
    for (const kind of this.profile.previous) this.profile.album[kind].met++
    return discoveries
  }
  victory(game: Game) {
    if (game.wonRecorded || game.result !== 'Toutes les pièces !') return false
    game.wonRecorded = true
    for (const kind of game.residents) {
      const stats = this.profile.album[kind]
      stats.won++
      stats.met = Math.max(stats.met, stats.won)
    }
    return game.beatPair
  }
  get saved() {
    return this.pending
  }
  checkpoint(game: Game) {
    this.pending = game.cleared ? game.nextHouse() : game.result ? null : game
    if (game.cleared && this.pending)
      this.pending.feats.mission = daily(Date.now())
    return this.store.write(key, this.pending ? encode(this.pending) : null)
  }
  records(level: number, night: boolean): number[] {
    try {
      const data = JSON.parse(
        this.store.read(this.recordKey(level, night)) || '[]',
      )
      if (
        Array.isArray(data) &&
        data.length === 2 &&
        data.every(Number.isFinite)
      )
        return data
    } catch {}
    return [0, 0]
  }
  private recordKey(level: number, night: boolean) {
    return 'panique' + level + (night ? '-night' : '')
  }
  finish(game: Game) {
    const level = game.round ? 3 : game.difficulty
    const best = this.records(level, game.night)[1]
    const stored = this.store.write(
      this.recordKey(level, game.night),
      JSON.stringify([game.points, Math.max(best, game.points)]),
    )
    return {
      record: game.points > best,
      saved: this.checkpoint(game) && stored,
    }
  }
}
