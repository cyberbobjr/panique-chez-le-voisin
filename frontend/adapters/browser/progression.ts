import { GameResult } from '../../../shared/domain/feedback.ts'
import { unlocks } from '../../../shared/domain/achievements.ts'
import type { Game } from '../../../shared/domain/game'
import type { Profile } from '../../../shared/domain/profile'
import type { Session } from '../../application/session.ts'
import { neighborName } from './briefing'
import { $ } from './dom'
import { notices } from './exploits'

export type Progression = ReturnType<typeof createProgression>

export type ProgressionPorts = {
  session: Session
  profile: Profile
  // Makes the next autosave run at the next frame.
  requestSave: () => void
}

// Rewards, discoveries and announcements. The profile is saved as soon as it changes.
export function createProgression({ session, profile, requestSave }: ProgressionPorts) {
  function saveProfile() {
    if (!session.saveProfile()) $('#unsaved').hidden = false
  }
  const messages = notices($('#toast'), (key, amount) => {
    if (profile.reward(key, amount) || amount) {
      saveProfile()
      requestSave()
    }
  })
  function reward(key: string, amount: number) {
    const title = profile.reward(key, amount)
    if (title || amount) {
      saveProfile()
      requestSave()
    }
    if (title) messages.badge(title)
  }
  function encounter(g: Game) {
    messages.begin(g)
    if (g.started) return
    const discoveries = session.encounter(g)
    if (discoveries.length)
      messages.discover(discoveries.map(neighborName).join(' · '))
    if (profile.completeAlbum) unlocks('district').forEach((id) => reward(id, 0))
    saveProfile()
  }
  function progress(g: Game, shared = false) {
    const paid = session.payEvent(g)
    if (paid === null) $('#unsaved').hidden = false
    if (paid !== false) requestSave()
    for (const key of g.neighborhood.awards)
      if (!profile.unlocked.includes(key)) reward(key, 0)
    if (g.result === GameResult.victory && !g.wonRecorded) {
      if (session.victory(g)) unlocks('pair').forEach((id) => reward(id, 0))
      const badges = session.houseRewards(g)
      for (const id of badges) reward(id, 0)
      messages.complete(g, badges)
      saveProfile()
    }
    messages.update(g, shared)
  }
  function payDuel(match: string, seat: number, earned: number) {
    if (session.payDuel(match, seat, earned) === null)
      $('#unsaved').hidden = false
  }
  return { saveProfile, reward, encounter, progress, payDuel }
}
