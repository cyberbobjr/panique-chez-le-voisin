import { daily } from '../domain/mischief.ts'
import { Configuration } from './config.ts'
import { Game } from '../domain/game.ts'
import { chooseTheme } from '../domain/settings.ts'

import { Profile } from '../domain/profile.ts'
import type { StoragePort } from './ports.ts'
import { encode, decode } from './snapshot.ts'
const profileKey = 'panique-collection-v1'
const key = 'panique-run-v1'
const receiptId = (g:Game) => [g.seed, g.mode, g.round].join('-')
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
  get lastTheme() {
    return Number(this.store.read('panique-last-theme') ?? -1)
  }
  start(level: number) {
    const seed = Math.floor(Math.random() * 4294967296)
    const game = new Game(
      level,
      seed,
      1,
      0,
      this.configuration.current,
      this.profile.previous,
      chooseTheme(this.configuration.current, level, this.profile.theme, seed, this.lastTheme),
    )
    game.feats.mission = daily(Date.now())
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
    this.store.write('panique-last-theme', String(game.theme))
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
    if (this.invalidSave) return false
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
  // Store the high-water mark with the wallet, even when the last run checkpoint
  // predates the pickup. A repeated frame cannot credit the same bonus twice.
  payEvent(game: Game) {
    const earned = game.calendar.earned
    if (!earned) return false
    const id = receiptId(game)
    const receipts = this.profile.receipts
    const delta = earned - (receipts[id] ?? 0)
    if (delta <= 0) return false
    this.profile.coins += delta
    receipts[id] = earned
    const keys = Object.keys(receipts)
    if (keys.length > 16) {
      const keep = this.pending && receiptId(this.pending)
      delete receipts[keys[0] === keep ? keys[1] : keys[0]]
    }
    if (!this.saveProfile()) return null
    return true
  }
  houseRewards(g: Game) {
    if (g.result !== 'Toutes les pièces !') return []
    const ids = []
    if (g.motion.chocolate) ids.push('chocolate')
    if (g.calendar.darkFinish) ids.push('stars')
    if (g.mode === 4 && g.calendar.lived) ids.push('surprise')
    if (!this.profile.visited.includes(g.theme)) {
      this.profile.visited.push(g.theme)
      this.saveProfile()
    }
    if (this.profile.visited.length === 6) ids.push('explorer')
    return ids.filter(id => !this.profile.unlocked.includes(id))
  }
  finishDuo(game: Game) {
    if (game.mode !== 4 || !game.result) return false
    const best = this.records(9, game.night)[1]
    return this.store.write(this.recordKey(9, game.night),
      JSON.stringify([game.points, Math.max(best, game.points)]))
  }
  finish(game: Game) {
    const level = game.mode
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
