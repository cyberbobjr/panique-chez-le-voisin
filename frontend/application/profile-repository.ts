import { Profile } from '../../shared/domain/profile.ts'
import type { StoragePort } from './ports.ts'

export const profileKey = 'panique-collection-v1'

// Conflict policy for the collection, shared by every write. The stored copy is the
// source of truth, and no write replaces data that this tab did not read.
// - save() writes this tab's whole snapshot only while the stored copy is the one it
//   read. Otherwise it refuses, so choices made in a stale tab stay unsaved and another
//   tab's purchases, costumes and achievements survive.
// - credit() re-reads the stored copy, applies the change to it and writes the result.
//   Coins and receipts rebase onto another tab's work, so nothing is lost and a receipt
//   is never paid twice. Unsaved choices of a stale tab are dropped by this rebase.
// A damaged stored collection refuses both, so it is never overwritten.
// A failed write is the only case where the two credits differ: with keepOnFailure the
// credit stays in memory and the next successful write stores it; otherwise nothing
// changes, so the same credit can be retried.
export class ProfileRepository {
  readonly profile: Profile
  private store: StoragePort
  private source: string | null
  constructor(store: StoragePort) {
    this.store = store
    this.source = store.read(profileKey)
    this.profile = new Profile(this.source)
  }
  save() {
    if (
      !this.profile.readable ||
      this.store.read(profileKey) !== this.source
    )
      return false
    const raw = JSON.stringify(this.profile)
    if (!this.store.write(profileKey, raw)) return false
    this.source = raw
    return true
  }
  // The change edits a copy: true writes it, false writes nothing, null refuses.
  credit(
    change: (next: Profile) => boolean | null,
    keepOnFailure = false,
  ): boolean | null {
    const raw = this.store.read(profileKey)
    if (raw !== this.source) {
      if (!raw) return null
      const stored = new Profile(raw)
      if (!stored.readable) return null
      Object.assign(this.profile, stored)
      this.source = raw
    }
    if (!this.profile.readable) return null
    const next = Object.assign(new Profile(), this.profile)
    const verdict = change(next)
    if (verdict !== true) return verdict
    const json = JSON.stringify(next)
    if (!this.store.write(profileKey, json)) {
      if (keepOnFailure) Object.assign(this.profile, next)
      return null
    }
    this.source = json
    Object.assign(this.profile, next)
    return true
  }
}
