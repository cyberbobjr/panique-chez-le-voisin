import { handle } from '../../server/api.ts'
import type { Env } from '../../server/api.ts'

export const onRequest = ({ request, env }: { request: Request; env: Env }) =>
  handle(request, env)
