import account from '../cloudflare.local.json'
import production from '../wrangler.prod-admin.json'
import staging from '../wrangler.preprod-db.json'
import { t } from '../dashboard/translations.ts'

// Dashboard URLs only. Access is handled by the user's Cloudflare session.
export function cloudflareLinks() {
  const target = document.getElementById('cloudflare')
  if (
    !target ||
    !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
  )
    return
  const base = 'https://dash.cloudflare.com/' + account.accountId + '/'
  const prod = production.d1_databases[0]
  const links = [
    [
      t('Trafic') + ' · raton.promptima.app',
      'promptima.app/analytics/traffic?host=raton.promptima.app',
    ],
    ['Pages · raton-news-cap', 'pages/view/raton-news-cap'],
    [
      'D1 · ' + prod.database_name,
      'workers/d1/databases/' + prod.database_id + '/metrics',
    ],
  ]
  if (location.port === '8793') {
    const test = staging.d1_databases[0]
    links.push([
      'D1 · ' + test.database_name,
      'workers/d1/databases/' + test.database_id + '/metrics',
    ])
  }
  const label = document.createElement('strong')
  label.textContent = 'Cloudflare'
  target.append(label)
  for (const [text, path] of links) {
    const link = document.createElement('a')
    link.href = base + path
    link.textContent = text + ' ↗'
    link.target = '_blank'
    link.rel = 'noopener noreferrer'
    target.append(link)
  }
  const note = document.createElement('p')
  note.textContent = t(
    'Pour le trafic, vérifie le filtre raton.promptima.app. Dans D1, consulte les lectures, les écritures et le stockage.',
  )
  target.append(note)
  target.hidden = false
}
