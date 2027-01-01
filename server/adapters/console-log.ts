import type { LogPort } from '../application/ports.ts'

export const consoleLog: LogPort = {
  failure: (entry) => console.error('request failed', entry),
}
