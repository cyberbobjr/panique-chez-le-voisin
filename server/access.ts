import { createRemoteJWKSet, jwtVerify } from 'jose'
import type { Operator } from './application/ports.ts'

export interface Access {
  ADMIN_ORIGIN?: string
  ACCESS_ISSUER?: string
  ACCESS_AUD?: string
  ADMIN_SUB?: string
  READER_SUB?: string
  LOCAL_DEMO?: string
  LOCAL_PROD_ADMIN?: string
}
const keys = new Map<string, ReturnType<typeof createRemoteJWKSet>>()

export async function authorize(
  request: Request,
  env: Access,
): Promise<Operator | null> {
  const { origin, protocol } = new URL(request.url)
  if (
    env.LOCAL_DEMO === 'yes' &&
    ['http://127.0.0.1:8791', 'http://127.0.0.1:8793'].includes(origin)
  )
    return { role: 'admin', actor: 'demo' }
  if (env.LOCAL_PROD_ADMIN === 'yes' && origin === 'http://127.0.0.1:8794')
    return { role: 'admin', actor: 'local-production' }
  // A valid assertion is meaningful only on the configured administrative host.
  if (protocol !== 'https:' || origin !== env.ADMIN_ORIGIN) return null
  const token = request.headers.get('Cf-Access-Jwt-Assertion')
  const issuer = env.ACCESS_ISSUER
  const audience = env.ACCESS_AUD
  if (
    !token ||
    !issuer ||
    !/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer) ||
    !audience
  )
    return null
  try {
    let jwks = keys.get(issuer)
    if (!jwks) {
      jwks = createRemoteJWKSet(new URL(issuer + '/cdn-cgi/access/certs'))
      keys.set(issuer, jwks)
    }
    const { payload } = await jwtVerify(token, jwks, {
      issuer,
      audience,
      algorithms: ['RS256'],
      requiredClaims: ['exp', 'sub'],
    })
    if (!payload.sub) return null
    const actor = payload.sub
    if (env.ADMIN_SUB?.split(',').includes(actor))
      return { role: 'admin', actor }
    if (env.READER_SUB?.split(',').includes(actor))
      return { role: 'reader', actor }
  } catch {
    /* Deny invalid assertions and unavailable key sets. */
  }
  return null
}
