import { validIdentity } from '../../shared/domain/identity.ts'
import type { Identity } from '../../shared/domain/identity.ts'
import type { OnlinePort, StoragePort } from './ports.ts'
import type { Usage } from '../../shared/application/usage.ts'

const key = 'panique-alias-v1'
type RecordData = {
  local?: Identity
  token?: string
  published?: Identity
  localOnly?: boolean
  pending?: boolean
}
export class Player {
  private store: StoragePort
  private remote: OnlinePort
  private data: RecordData = {}
  constructor(store: StoragePort, remote: OnlinePort) {
    this.store = store
    this.remote = remote
    try {
      const record = JSON.parse(store.read(key) || '{}')
      if (validIdentity(record.local)) this.data.local = record.local
      if (record.localOnly === true) {
        this.data.localOnly = true
        if (record.pending === true) this.data.pending = true
      }
      if (/^[0-9a-f]{64}$/.test(record.token)) {
        this.data.token = record.token
        if (validIdentity(record.published))
          this.data.published = record.published
      }
    } catch {
      /* Independent of the collection and saved run. */
    }
  }
  get local() {
    return this.data.local
  }
  get published() {
    return this.data.published
  }
  get linked() {
    return !!this.data.token
  }
  private save(data: RecordData) {
    if (
      !this.store.write(
        key,
        Object.keys(data).length ? JSON.stringify(data) : null,
      )
    )
      throw Error('Storage')
    this.data = data
  }
  keep(local: Identity, pending = false) {
    if (!validIdentity(local)) throw Error('Invalid')
    // Even private browsers with unavailable storage can start a local game.
    this.data = { ...this.data, local, localOnly: true, pending }
    return this.store.write(key, JSON.stringify(this.data))
  }
  get pending() {
    return !!this.data.pending
  }
  async confirm(local: Identity, hosted: boolean) {
    if (!validIdentity(local)) throw Error('Invalid')
    if (hosted) {
      try {
        return (await this.publish(local)) ? 'saved' : 'taken'
      } catch {
        // Reuse the same proof even if the request reached D1 but the reply was lost.
        return this.keep(local, true) ? 'pending' : 'temporary'
      }
    }
    return this.keep(local) ? 'saved' : 'temporary'
  }

  usage(data: Usage) {
    const token =
      !this.data.localOnly &&
      this.published &&
      this.published.alias === this.local?.alias
        ? this.data.token
        : undefined
    if (!data.guest || token) return this.remote.usage(data, token)
  }
  forgetExpired(alias: string) {
    if (this.published?.alias !== alias) return
    this.data = { local: this.local, token: this.data.token, localOnly: true }
    this.store.write(key, JSON.stringify(this.data))
  }
  available(alias: string) {
    return this.remote.available(alias, this.data.token)
  }
  async publish(local: Identity) {
    if (!validIdentity(local)) throw Error('Invalid')
    const token =
      this.data.token ??
      Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) =>
        b.toString(16).padStart(2, '0'),
      ).join('')
    // Persist first so a lost response never leaves an inaccessible reservation.
    this.save({ ...this.data, token })
    if (!(await this.remote.publish(local, token))) {
      if (!this.data.published)
        this.save(this.local ? { local: this.local } : {})
      return false
    }
    this.save({ token, local, published: local })
    return true
  }
  async remove() {
    if (this.data.token) await this.remote.remove(this.data.token)
    this.save({})
  }
}
