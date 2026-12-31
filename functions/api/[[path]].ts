import { handle } from '../../server/cloudflare.ts'
import type { Env } from '../../server/cloudflare.ts'

export const onRequest = ({ request, env }: { request: Request; env: Env }) =>
  handle(request, env)
