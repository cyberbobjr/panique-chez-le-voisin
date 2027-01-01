import { GameResult } from '../../shared/domain/feedback.ts'
import { unlocks } from '../../shared/domain/achievements.ts'
import { playable } from '../../shared/domain/houses.ts'
import { GameMode } from '../../shared/domain/modes.ts'
import type { Game } from '../../shared/domain/game.ts'
import type { ProfileRepository } from './profile-repository.ts'

const receiptId = (g: Game) => [g.seed, g.mode, g.round].join('-')

// Rules that turn play into collection progress: albums, houses, achievements and coins.
export class RewardService {
  private profiles: ProfileRepository
  constructor(profiles: ProfileRepository) {
    this.profiles = profiles
  }
  private get profile() {
    return this.profiles.profile
  }
  // Called once per house. Returns the neighbours met for the first time.
  meet(game: Game) {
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
  houseRewards(g: Game) {
    if (g.result !== GameResult.victory) return []
    const ids = []
    if (g.motion.chocolate) ids.push(...unlocks('chocolate'))
    if (g.calendar.darkFinish) ids.push(...unlocks('stars'))
    if (g.mode === GameMode.Surprises && g.calendar.lived)
      ids.push(...unlocks('surprise'))
    if (!this.profile.visited.includes(g.theme)) {
      this.profile.visited.push(g.theme)
      this.profiles.save()
    }
    if (this.profile.visited.length === playable.length)
      ids.push(...unlocks('explorer'))
    return ids.filter((id) => !this.profile.unlocked.includes(id))
  }
  // `pending` is the resumable run; its receipt is the last one kept when the list is full.
  payEvent(game: Game, pending: Game | null) {
    const earned = game.calendar.earned
    if (!earned) return false
    const id = receiptId(game)
    return this.profiles.credit((next) => {
      const delta = earned - (next.receipts[id] ?? 0)
      if (delta <= 0) return false
      const receipts = { ...next.receipts, [id]: earned }
      const keys = Object.keys(receipts)
      if (keys.length > 16) {
        const keep = pending && receiptId(pending)
        delete receipts[keys[0] === keep ? keys[1] : keys[0]]
      }
      next.coins += delta
      next.receipts = receipts
      return true
    }, true)
  }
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
    return this.profiles.credit((next) => {
      const receipts = next.duelReceipts
      const delta = earned - (receipts[id] ?? 0)
      if (delta <= 0) return false
      if (!Number.isSafeInteger(next.coins + delta)) return null
      const updated = { ...receipts, [id]: earned }
      const now = Date.now()
      const times = { ...next.duelUpdated, [id]: now }
      // Keep at least 32 results and every recent receipt, even across a burst
      // of very short matches. Rooms retain a settled result for five minutes.
      for (const old of Object.keys(updated).slice(0, -32)) {
        if (now - (times[old] ?? 0) <= 86400000) continue
        delete updated[old]
        delete times[old]
      }
      next.coins += delta
      next.duelReceipts = updated
      next.duelUpdated = times
      return true
    })
  }
}
