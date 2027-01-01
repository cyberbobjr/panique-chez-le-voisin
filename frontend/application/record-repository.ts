import { GameMode } from '../../shared/domain/modes.ts'
import type { StoragePort } from './ports.ts'
import { encodeUsage } from '../../shared/application/usage.ts'

const lastThemeKey = 'panique-last-theme'
// Co-op Surprises keep their own record, under its usage code.
export const duoRecordLevel = encodeUsage('coop', GameMode.Surprises)

// Score records per mode and night, plus the last house theme shown.
export class RecordRepository {
  private store: StoragePort
  constructor(store: StoragePort) {
    this.store = store
  }
  get lastTheme() {
    return Number(this.store.read(lastThemeKey) ?? -1)
  }
  rememberTheme(theme: number) {
    return this.store.write(lastThemeKey, String(theme))
  }
  // [last points, best points]
  read(level: number, night: boolean): number[] {
    try {
      const data = JSON.parse(this.store.read(this.key(level, night)) || '[]')
      if (
        Array.isArray(data) &&
        data.length === 2 &&
        data.every(Number.isFinite)
      )
        return data
    } catch {
      // A damaged record counts as no record; the next finished run rewrites it.
    }
    return [0, 0]
  }
  remember(level: number, night: boolean, points: number) {
    const best = this.read(level, night)[1]
    const stored = this.store.write(
      this.key(level, night),
      JSON.stringify([points, Math.max(best, points)]),
    )
    return { record: points > best, stored }
  }
  private key(level: number, night: boolean) {
    return 'panique' + level + (night ? '-night' : '')
  }
}
