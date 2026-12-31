import { version } from '../../../package.json'
import { t } from './i18n'

export function setupUpdates(button: HTMLButtonElement, inMenu: () => boolean) {
  let target = '',
    applying = false
  function translate() {
    button.disabled = !target || applying
    button.textContent = target ? '↻ v' + target : 'v' + version
    button.title = target ? t('Rafraîchir') + ' · v' + target : ''
    button.ariaLabel = button.title || button.textContent
  }
  async function watch() {
    const workers = navigator.serviceWorker
    const found = await workers
      .register('/sw.js', { updateViaCache: 'none' })
      .catch(() => workers.getRegistration())
    if (!found) return
    const registration = found
    // A second tab may already have activated the release. Never reload that tab's game.
    const candidate = () => registration.waiting || workers.controller
    function inspect() {
      candidate()?.postMessage('version')
    }
    workers.addEventListener('message', (event) => {
      if (
        event.source !== candidate() ||
        typeof event.data?.release !== 'string'
      )
        return
      target = event.data.release === version ? '' : event.data.release
      translate()
    })
    function installing() {
      const worker = registration.installing
      worker?.addEventListener('statechange', () => {
        if (worker.state === 'installed' || worker.state === 'redundant')
          inspect()
      })
    }
    registration.addEventListener('updatefound', installing)
    installing()
    inspect()
    let timeout = 0
    workers.addEventListener('controllerchange', () => {
      clearTimeout(timeout)
      if (applying && inMenu()) return location.reload()
      applying = false
      inspect()
    })
    button.onclick = () => {
      if (!inMenu() || !target || applying) return
      if (!registration.waiting) return location.reload()
      applying = true
      translate()
      timeout = window.setTimeout(() => {
        applying = false
        translate()
        inspect()
      }, 10000)
      registration.waiting.postMessage('refresh')
    }
    let last = 0
    function check() {
      inspect()
      if (document.hidden || !navigator.onLine || Date.now() - last < 30000)
        return
      last = Date.now()
      void registration.update().catch(() => {})
    }
    if (
      workers.controller &&
      !registration.waiting &&
      !registration.installing &&
      navigator.onLine
    )
      void registration.update().catch(() => {})
    window.addEventListener('online', check)
    document.addEventListener('visibilitychange', check)
    window.setInterval(() => {
      if (inMenu()) check()
    }, 300000)
  }
  return { translate, watch }
}

const highlights = [
  [
    '🏡',
    'Rencontre le dormeur, le détective, le sportif, la mamie et le bricoleur !',
  ],
  [
    '🐶',
    'Le chien pisteur a du flair ! Trouve une friandise pour le distraire.',
  ],
  ['👀', 'Avant chaque maison, découvre qui t’attend et comment lui échapper.'],
  [
    '📖',
    'Remplis ton album gratuit dans l’onglet Voisins et gagne 8 nouveaux succès !',
  ],
]

export function setupNews(
  panel: HTMLDialogElement,
  read: HTMLButtonElement,
  notice: { pending: boolean; acknowledge: () => boolean },
) {
  const close = panel.querySelector<HTMLButtonElement>('#closeNews')!
  const list = panel.querySelector('#newsList')!
  const title = panel.querySelector('#newsTitle')!
  panel.querySelector('#releaseNumber')!.textContent = 'v' + version
  function translate() {
    title.textContent = t('Drôles de voisins')
    read.textContent = t('Nouveautés') + ' · v' + version
    close.textContent = t('Compris !')
    list.replaceChildren(
      ...highlights.map(([icon, text]) => {
        const li = document.createElement('li')
        const symbol = document.createElement('span')
        symbol.setAttribute('aria-hidden', 'true')
        symbol.textContent = icon
        li.append(symbol, t(text))
        return li
      }),
    )
  }
  function show() {
    panel.showModal()
    list.scrollTop = 0
  }
  read.onclick = show
  close.onclick = () => panel.close()
  panel.addEventListener('close', notice.acknowledge)
  function start(ready: () => void) {
    if (!notice.pending || panel.open) return ready()
    panel.addEventListener('close', ready, { once: true })
    show()
  }
  return { translate, start }
}
