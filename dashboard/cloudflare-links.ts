import { t } from './translations.ts'

type D1Config = {
  d1_databases: { database_name: string; database_id: string }[]
}
export type CloudflareConfigs = {
  account: { accountId: string }
  production: D1Config
  staging: D1Config
}

// Dashboard URLs only. Access is handled by the user's Cloudflare session.
export function cloudflareLinks(configs: CloudflareConfigs | null) {
  const target = document.getElementById('cloudflare')
  if (
    !configs ||
    !target ||
    !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
  )
    return
  const base = 'https://dash.cloudflare.com/' + configs.account.accountId + '/'
  const prod = configs.production.d1_databases[0]
  const links = [
    [
      t('traffic.title') + ' · raton.promptima.app',
      'promptima.app/analytics/traffic?host=raton.promptima.app',
    ],
    ['Pages · raton-news-cap', 'pages/view/raton-news-cap'],
    [
      'D1 · ' + prod.database_name,
      'workers/d1/databases/' + prod.database_id + '/metrics',
    ],
  ]
  if (location.port === '8793') {
    const test = configs.staging.d1_databases[0]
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
  note.textContent = t('traffic.filter')
  target.append(note)
  target.hidden = false
}
