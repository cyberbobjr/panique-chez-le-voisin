// Use only the URL path. A query string or a nickname cannot trigger this rule.
export const host = 'raton.promptima.app'
export const markers = [
  '/.env',
  '.php',
  '/.git/',
  '/.svn/',
  '/.aws/',
  '/wp-admin',
  '/wp-content/',
  '/wp-includes/',
  '/phpmyadmin',
  '/cgi-bin/',
]
export const firewallRule = {
  description:
    'Panique - chemins de sondage uniquement sur raton.promptima.app',
  action: 'block',
  expression:
    '(http.host eq "' +
    host +
    '" and (' +
    markers
      .map((s) => 'lower(http.request.uri.path) contains "' + s + '"')
      .join(' or ') +
    '))',
  enabled: true,
}
