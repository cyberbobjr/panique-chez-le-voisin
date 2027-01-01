import { defaults, validRules } from '../../shared/domain/rules.ts'
import type { OnlinePort, StoragePort } from './ports.ts'

const key = 'panique-rules-v1'
export class Configuration {
  current = defaults
  private store: StoragePort
  constructor(store: StoragePort) {
    this.store = store
    try {
      const cached = JSON.parse(store.read(key) || 'null')
      if (validRules(cached)) this.current = cached
    } catch {
      /* Corrupted cache leaves the original game playable. */
    }
  }

  async refresh(remote: Pick<OnlinePort, 'rules'>) {
    try {
      const next = await remote.rules()
      if (!validRules(next)) return false
      this.current = next
      this.store.write(key, JSON.stringify(next))
      return true
    } catch {
      return false
    }
  }
}
