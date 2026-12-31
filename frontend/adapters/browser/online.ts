import type { OnlinePort } from '../../application/ports.ts'
export const hosted =
  location.protocol !== 'file:' &&
  !!document.querySelector('link[rel=manifest]')

async function request(
  path: string,
  method = 'GET',
  data?: unknown,
  token?: string,
) {
  if (!hosted || !navigator.onLine) throw Error('Offline')
  const response = await fetch('/api/' + path, {
    method,
    cache: 'no-store',
    credentials: 'omit',
    redirect: 'error',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
    },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(path === 'availability' ? 2200 : 4500),
  })
  if (response.status === 409) return { conflict: true }
  if (!response.ok) throw Error('Unavailable')
  return response.json()
}
export const online: OnlinePort = {
  rules: () => request('rules'),
  async usage(data, token) {
    try {
      await request('usage', 'POST', data, token)
    } catch {
      /* Offline plays stay local. */
    }
  },
  async available(alias, token) {
    const data = await request('availability', 'POST', { alias }, token)
    if (typeof data.available !== 'boolean') throw Error('Unavailable')
    return {
      available: data.available,
      // A 1.2 server during a rollback cannot certify that a reservation expired.
      owned: data.owned !== false,
      suspended: data.suspended === true,
    }
  },
  async publish(profile, token) {
    const data = await request('player', 'PUT', profile, token)
    if (data.conflict) return false
    if (!data.ok) throw Error('Unavailable')
    return true
  },
  async remove(token) {
    if (!(await request('player', 'DELETE', {}, token)).ok)
      throw Error('Unavailable')
  },
}
