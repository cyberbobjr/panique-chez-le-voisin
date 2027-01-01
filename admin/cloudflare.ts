import account from '../cloudflare.local.json'
import production from '../wrangler.prod-admin.json'
import staging from '../wrangler.preprod-db.json'
import { cloudflareLinks as renderLinks } from '../dashboard/cloudflare-links.ts'

export function cloudflareLinks() {
  renderLinks({ account, production, staging })
}
