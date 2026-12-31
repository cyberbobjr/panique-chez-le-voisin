import { Session } from '../frontend/application/session.ts'
import { local } from '../frontend/adapters/storage/local.ts'
import { version } from '../package.json'
import { cloudflareLinks } from './cloudflare.ts'
cloudflareLinks()
const session = new Session(local)
const game = session.saved
const modes = ['Facile', 'Normal', 'Difficile', 'Défi']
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
      game.round ? 'Défi · maison ' + game.round : modes[game.difficulty],
      game.night ? 'Nuit' : 'Jour',
      game.points + ' points',
      Math.ceil(game.time) + ' s restantes',
    ].join(' · ')
  : session.invalidSave
    ? 'Sauvegarde illisible'
    : 'Aucune partie en cours'
document.querySelector('#collection')!.textContent =
  session.profile.coins +
  ' pièces · ' +
  session.profile.unlocked.length +
  ' succès'
const tbody = document.querySelector('tbody')!
for (const { mode, night, values } of scores) {
  const tr = tbody.insertRow()
  const header = document.createElement('th')
  header.scope = 'row'
  header.textContent = mode + (night ? ' 🌙' : ' ☀️')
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
