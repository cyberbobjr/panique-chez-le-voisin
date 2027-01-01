import { t, translatePage } from '../dashboard/translations.ts'
import { modes } from '../frontend/adapters/browser/i18n.ts'
import { Session } from '../frontend/application/session.ts'
import { local } from '../frontend/adapters/storage/local.ts'
import { version } from '../package.json'
import { cloudflareLinks } from './cloudflare.ts'
translatePage('local.title')
cloudflareLinks()
const session = new Session(local)
const game = session.saved
const scores = modes.flatMap((mode, i) =>
  [false, true].map((night) => ({
    mode,
    night,
    values: session.records(i, night),
  })),
)
document.querySelector('#version')!.textContent = 'v' + version
document.querySelector('#run')!.textContent = game
  ? [
      game.round
        ? t('mode.challenge') + ' · ' + t('house.title') + ' ' + game.round
        : t(modes[game.mode]),
      t(game.night ? 'time.night' : 'time.day'),
      game.points + ' ' + t('score.points'),
      Math.ceil(game.time) + ' ' + t('time.remaining'),
    ].join(' · ')
  : session.invalidSave
    ? t('local.invalid')
    : t('local.empty')
document.querySelector('#collection')!.textContent =
  session.profile.coins +
  ' ' +
  t('score.coins') +
  ' · ' +
  session.profile.unlocked.length +
  ' ' +
  t('shop.awards')
const tbody = document.querySelector('tbody')!
for (const { mode, night, values } of scores) {
  const tr = tbody.insertRow()
  const header = document.createElement('th')
  header.scope = 'row'
  header.textContent = t(mode) + (night ? ' 🌙' : ' ☀️')
  tr.append(header)
  for (const value of values) tr.insertCell().textContent = String(value)
}
document.querySelector('#export')!.addEventListener('click', () => {
  const summary = {
    version,
    scores,
    canResume: !!game,
    invalidSave: session.invalidSave,
  }
  const link = document.createElement('a')
  link.href =
    'data:application/json;charset=utf-8,' +
    encodeURIComponent(JSON.stringify(summary, null, 2))
  link.download = 'panique-' + version + '.json'
  link.click()
})
