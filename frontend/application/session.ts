import { GameResult } from '../domain/feedback.ts'
import { unlocks } from '../domain/achievements.ts'
import { playable } from '../domain/houses.ts'
import { daily } from '../domain/mischief.ts'
import { Configuration } from './config.ts'
import { Game } from '../domain/game.ts'
import { chooseTheme } from '../domain/settings.ts'

import { Profile } from '../domain/profile.ts'
import type { StoragePort } from './ports.ts'
import { encode, decode } from './snapshot.ts'
const profileKey = 'panique-collection-v1'
const key = 'panique-run-v1'
const receiptId = (g: Game) => [g.seed, g.mode, g.round].join('-')
export class Session {
  invalidSave = false
  readonly profile: Profile
  readonly configuration: Configuration
  private store: StoragePort
  private profileSource: string | null
  private pending: Game | null = null
  constructor(store: StoragePort) {
    this.store = store
    this.configuration = new Configuration(store)
    this.profileSource = store.read(profileKey)
    this.profile = new Profile(this.profileSource)
    const raw = store.read(key)
    if (raw)
      try {
        this.pending = decode(raw)
      } catch {
        this.invalidSave = true
      }
  }
  saveProfile() {
    // Never let an older tab overwrite a newer collection or a damaged save.
    if (
      !this.profile.readable ||
      this.store.read(profileKey) !== this.profileSource
    )
      return false
    const raw = JSON.stringify(this.profile)
    if (!this.store.write(profileKey, raw)) return false
    this.profileSource = raw
    return true
  }
  get lastTheme() {
    return Number(this.store.read('panique-last-theme') ?? -1)
  }
  start(level: number) {
    const seed = Math.floor(Math.random() * 4294967296)
    // Older readers reject unknown settings in a schema 5 checkpoint.
    const { duel: _duel, ...solo } = this.configuration.current
    const game = new Game(
      level,
      seed,
      1,
      0,
      solo,
      this.profile.previous,
      chooseTheme(
        this.configuration.current,
        level,
        this.profile.theme,
        seed,
        this.lastTheme,
      ),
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
    if (game.wonRecorded || game.result !== GameResult.victory) return false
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
  payDuel(match: string, seat: number, earned: number) {
    if (
      !/^[a-f0-9-]{36}$/.test(match) ||
      (seat !== 0 && seat !== 1) ||
      !Number.isSafeInteger(earned) ||
      earned <= 0
    )
      return false
    const id = match + ':' + seat
    if (earned <= (this.profile.duelReceipts[id] ?? 0)) return false
    // A second tab may have bought an outfit since this match started.
    const raw = this.store.read(profileKey)
    if (raw !== this.profileSource) {
      if (!raw) return null
      const current = new Profile(raw)
      if (!current.readable) return null
      Object.assign(this.profile, current)
      this.profileSource = raw
    }
    const receipts = this.profile.duelReceipts
    const delta = earned - (receipts[id] ?? 0)
    if (delta <= 0) return false
    if (
      !this.profile.readable ||
      !Number.isSafeInteger(this.profile.coins + delta)
    )
      return null
    const updated = { ...receipts, [id]: earned }
    const now = Date.now()
    const times = { ...this.profile.duelUpdated, [id]: now }
    // Keep at least 32 results and every recent receipt, even across a burst
    // of very short matches. Rooms retain a settled result for five minutes.
    for (const old of Object.keys(updated).slice(0, -32)) {
      if (now - (times[old] ?? 0) <= 86400000) continue
      delete updated[old]
      delete times[old]
    }
    const coins = this.profile.coins + delta
    const next = JSON.stringify({
      ...this.profile,
      coins,
      duelReceipts: updated,
      duelUpdated: times,
    })
    // Publish the receipt and balance together, so a failed write can be retried.
    if (!this.store.write(profileKey, next)) return null
    this.profileSource = next
    this.profile.coins = coins
    this.profile.duelReceipts = updated
    this.profile.duelUpdated = times
    return true
  }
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
    if (g.result !== GameResult.victory) return []
    const ids = []
    if (g.motion.chocolate) ids.push(...unlocks('chocolate'))
    if (g.calendar.darkFinish) ids.push(...unlocks('stars'))
    if (g.mode === 4 && g.calendar.lived) ids.push(...unlocks('surprise'))
    if (!this.profile.visited.includes(g.theme)) {
      this.profile.visited.push(g.theme)
      this.saveProfile()
    }
    if (this.profile.visited.length === playable.length)
      ids.push(...unlocks('explorer'))
    return ids.filter((id) => !this.profile.unlocked.includes(id))
  }
  finishDuo(game: Game) {
    if (game.mode !== 4 || !game.result) return false
    const best = this.records(9, game.night)[1]
    return this.store.write(
      this.recordKey(9, game.night),
      JSON.stringify([game.points, Math.max(best, game.points)]),
    )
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
