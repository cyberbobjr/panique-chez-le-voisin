import type { StoragePort } from './ports.ts'

// Earlier versions have no release marker. Existing players still get their first notice.
export function releaseNotice(storage: StoragePort, version: string) {
  const key = 'panique-news-v' + version
  const returning = [
    'panique-alias-v1',
    'panique-run-v1',
    'panique-collection-v1',
  ].some((k) => storage.read(k) !== null)
  const pending = returning && storage.read(key) !== 'read'
  const acknowledge = () => storage.write(key, 'read')
  if (!returning) acknowledge()
  return { pending, acknowledge }
}
