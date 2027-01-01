import { daily } from '../../shared/domain/mischief.ts'
import { Configuration } from './config.ts'
import { Game } from '../../shared/domain/game.ts'
import { chooseTheme } from '../../shared/domain/settings.ts'
import { traitsOf } from '../../shared/domain/modes.ts'
import type { Profile } from '../../shared/domain/profile.ts'
import type { StoragePort } from './ports.ts'
import { encode, decode } from './snapshot.ts'
import { ProfileRepository } from './profile-repository.ts'
import { RecordRepository, duoRecordLevel } from './record-repository.ts'
import { RewardService } from './reward-service.ts'

export { duoRecordLevel }

const key = 'panique-run-v1'

// The run to resume after a checkpoint: the next house once cleared, nothing once over, else this run.
function pendingRun(game: Game) {
  if (game.cleared) return game.nextHouse()
  return game.result ? null : game
}

export class Session {
  invalidSave = false
  readonly profile: Profile
  readonly configuration: Configuration
  private store: StoragePort
  private profiles: ProfileRepository
  private scores: RecordRepository
  private rewards: RewardService
  private pending: Game | null = null
  constructor(store: StoragePort) {
    this.store = store
    this.configuration = new Configuration(store)
    this.profiles = new ProfileRepository(store)
    this.profile = this.profiles.profile
    this.scores = new RecordRepository(store)
    this.rewards = new RewardService(this.profiles)
    const raw = store.read(key)
    if (raw)
      try {
        this.pending = decode(raw)
      } catch {
        this.invalidSave = true
      }
  }
  saveProfile() {
    return this.profiles.save()
  }
  get lastTheme() {
    return this.scores.lastTheme
  }
  start(level: number) {
    const seed = Math.floor(Math.random() * 4294967296)
    // Older readers reject unknown settings in a schema 5 checkpoint.
    const { duel: _duel, ...solo } = this.configuration.current
    const game = new Game({
      difficulty: level,
      seed,
      round: 1,
      bank: 0,
      rules: solo,
      previous: this.profile.previous,
      theme: chooseTheme(
        this.configuration.current,
        level,
        this.profile.theme,
        seed,
        this.lastTheme,
      ),
    })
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
    this.scores.rememberTheme(game.theme)
    return this.rewards.meet(game)
  }
  victory(game: Game) {
    return this.rewards.victory(game)
  }
  get saved() {
    return this.pending
  }
  checkpoint(game: Game) {
    this.pending = pendingRun(game)
    if (game.cleared && this.pending)
      this.pending.feats.mission = daily(Date.now())
    if (this.invalidSave) return false
    return this.store.write(key, this.pending ? encode(this.pending) : null)
  }
  records(level: number, night: boolean): number[] {
    return this.scores.read(level, night)
  }
  payDuel(match: string, seat: number, earned: number) {
    return this.rewards.payDuel(match, seat, earned)
  }
  payEvent(game: Game) {
    return this.rewards.payEvent(game, this.pending)
  }
  houseRewards(g: Game) {
    return this.rewards.houseRewards(g)
  }
  finishDuo(game: Game) {
    if (!traitsOf(game.mode)?.duoRecords || !game.result) return false
    return this.scores.remember(
      duoRecordLevel,
      game.night,
      game.points,
    ).stored
  }
  finish(game: Game) {
    const { record, stored } = this.scores.remember(
      game.mode,
      game.night,
      game.points,
    )
    return {
      record,
      saved: this.checkpoint(game) && stored,
    }
  }
}
