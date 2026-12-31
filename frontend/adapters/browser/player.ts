import { Player } from '../../application/identity.ts'
import type { OnlinePort, StoragePort } from '../../application/ports.ts'
import { animals, colors, avatars } from '../../domain/identity.ts'
import { costumes } from '../../domain/profile.ts'
import { t } from './i18n'
import { preview } from './art'

const el = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.querySelector<T>('#' + id)!
const animalIcons = [
  '🦝',
  '🐼',
  '🐨',
  '🦊',
  '🐱',
  '🐯',
  '🐦',
  '🦫',
  '🦉',
  '🐧',
  '🐆',
  '🐰',
  '🦬',
  '🦤',
  '🥝',
  '🦎',
]
const flavorIcons = [
  '🌊',
  '🪸',
  '🍊',
  '🫐',
  '🌿',
  '🍋',
  '🍒',
  '🍮',
  '🟣',
  '🍫',
  '🥥',
  '🟢',
  '🍨',
  '🍯',
  '🫘',
  '🔴',
]
const titles = ['Animal', 'Couleur', 'Numéro']
const pick = (items: string[]) =>
  items[Math.floor(Math.random() * items.length)]
const offline = 'Tu peux jouer, on vérifiera ton pseudo plus tard.'

export function setupIdentity(
  store: StoragePort,
  remote: OnlinePort,
  hosted: boolean,
) {
  const player = new Player(store, remote)
  const open = el('identity'),
    dialog = el<HTMLDialogElement>('player'),
    picker = el<HTMLDialogElement>('namePicker'),
    deletion = el<HTMLDialogElement>('deleteProfile')
  const fields = [...el('words').querySelectorAll('button')]
  let avatar = 0,
    parts: string[] = [],
    busy = false,
    required = false,
    message = ''
  const taken = new Set<string>()
  let suspended = false
  let deferred = false
  let afterStart: (() => void) | undefined
  const draft = () => ({ alias: parts.join('-'), avatar })
  const buttons = avatars.map((id) => {
    const b = document.createElement('button')
    const canvas = document.createElement('canvas')
    canvas.width = 72
    canvas.height = 64
    preview(canvas, id)
    b.append(canvas)
    b.onclick = () => {
      avatar = id
      render()
    }
    el('avatars').append(b)
    return b
  })
  const band = el('portraitBand').querySelectorAll('canvas')
  preview(band[0], avatars[2])
  preview(band[2], avatars[4])
  function say(key: string) {
    message = key
    el('identityStatus').textContent = t(key)
  }
  function render() {
    const intro = !parts.length
    dialog.classList.toggle('intro', intro)
    el('editProfile').hidden = intro
    el('choicePrompt').hidden = !intro
    el('alias').textContent = draft().alias
    fields.forEach((b, i) => {
      b.textContent = parts[i] || ''
      b.ariaLabel = t(titles[i]) + ' · ' + b.textContent
    })
    preview(band[1], avatar)
    buttons.forEach((b, i) => {
      b.ariaLabel = t(costumes[avatars[i]].name)
      b.setAttribute('aria-pressed', String(avatar === avatars[i]))
    })
    open.querySelector('span')!.textContent = player.local?.alias || t('Profil')
    open.title = t('Mon profil')
    open.ariaLabel = [t('Mon profil'), player.local?.alias]
      .filter(Boolean)
      .join(' · ')
    preview(open.querySelector('canvas')!, player.local?.avatar ?? 0)
    el('forget').hidden = !player.local && !player.linked
    el('dismissPlayer').hidden = required
    el('playerTitle').textContent = t(
      required ? 'Choisis ton pseudo' : 'Mon profil',
    )
    el<HTMLButtonElement>('saveProfile').disabled =
      busy || taken.has(draft().alias)
    el('identityNotice').hidden = !hosted
  }
  function translate() {
    for (const [id, key] of Object.entries({
      choicePrompt: 'Comment veux-tu créer ton pseudo ?',
      forget: 'Supprimer le profil',
      identityNotice:
        'Le jeu garde ton pseudo et ton raton pendant 90 jours et tes résultats pendant 30 jours.',
      removeTitle: 'Supprimer ton pseudo et ton raton ? Tu gardes tes pièces.',
      cancelDelete: 'Annuler',
      confirmDelete: 'Supprimer le profil',
    }))
      el(id).textContent = t(key)
    el('manual').querySelector('b')!.textContent = t('Je choisis')
    el('shuffle').querySelector('b')!.textContent = t('Au hasard')
    say(message)
    render()
  }
  function show(mandatory = false, notice = '') {
    required = mandatory
    parts = player.local?.alias.split('-') ?? []
    avatar = player.local?.avatar ?? 0
    say(notice)
    render()
    dialog.showModal()
    dialog.scrollTop = 0
    el('manual').focus()
  }
  function finish() {
    required = false
    dialog.close()
    afterStart?.()
    afterStart = undefined
  }
  open.onclick = () => {
    show()
    void run(async () => {
      await check()
    })
  }
  el('dismissPlayer').onclick = () => dialog.close()
  el('playerLanguage').onclick = () => el('language').click()
  dialog.oncancel = (e) => {
    if (required || busy) e.preventDefault()
  }
  async function run(task: () => Promise<void>) {
    if (busy) return
    busy = true
    const focused = document.activeElement
    const controls = dialog.querySelectorAll('button')
    controls.forEach((b) => (b.disabled = true))
    say('…')
    try {
      await task()
    } catch (e) {
      say(
        e instanceof Error && e.message === 'Storage'
          ? 'Sauvegarde indisponible sur ce navigateur.'
          : offline,
      )
    } finally {
      busy = false
      controls.forEach((b) => (b.disabled = false))
      render()
      if (
        dialog.open &&
        focused instanceof HTMLButtonElement &&
        dialog.contains(focused)
      )
        focused.focus({ preventScroll: true })
      if (dialog.open && message)
        el('identityStatus').scrollIntoView({ block: 'nearest' })
    }
  }
  async function check() {
    if (!hosted) {
      say('')
      return 'local'
    }
    try {
      const alias = draft().alias
      const result = await player.available(alias)
      deferred = false
      suspended = result.suspended
      if (result.available) taken.delete(alias)
      else taken.add(alias)
      say(
        !result.available
          ? 'Pseudo déjà pris.'
          : result.suspended
            ? 'Tu peux jouer avec ton raton.'
            : 'Pseudo disponible pour toi !',
      )
      return !result.available
        ? 'taken'
        : result.suspended
          ? 'suspended'
          : 'free'
    } catch {
      deferred = true
      if (taken.has(draft().alias)) {
        say('Pseudo déjà pris.')
        return 'taken'
      }
      say(offline)
      return null
    }
  }
  el('shuffle').onclick = () =>
    run(async () => {
      for (let i = 0; i < 4; i++) {
        const last = parts[2]
        const num =
          last === undefined
            ? Math.floor(Math.random() * 100)
            : (Math.floor(Math.random() * 99) + Number(last) + 1) % 100
        parts = [pick(animals), pick(colors), String(num).padStart(2, '0')]
        render()
        if ((await check()) !== 'taken') break
      }
    })
  el('saveProfile').onclick = () =>
    run(async () => {
      const choice = draft()
      if (taken.has(choice.alias)) {
        say('Pseudo déjà pris.')
        return
      }
      if (hosted && !suspended && (deferred || !navigator.onLine)) {
        // No second timeout if the availability request already failed.
        player.keep(choice, true)
        finish()
        return
      }
      const result = await player.confirm(choice, hosted && !suspended)
      if (result === 'taken') {
        taken.add(choice.alias)
        say('Pseudo déjà pris.')
        return
      }
      finish()
    })
  el('forget').onclick = () => deletion.showModal()
  el('cancelDelete').onclick = () => deletion.close()
  el('confirmDelete').onclick = () => {
    deletion.close()
    void run(async () => {
      try {
        await player.remove()
      } catch {
        say('Pour supprimer ton profil, reconnecte la tablette à Internet.')
        return
      }
      required = true
      parts = []
      avatar = 0
      suspended = false
      say('Profil supprimé.')
      dialog.scrollTop = 0
    })
  }

  let pending: string[] = [],
    step = 0,
    sequence = false
  const choices = el('partChoices')
  function choose(index: number, all = false) {
    pending = all ? ['', '', ''] : [...parts]
    sequence = all
    picker.showModal()
    paintStep(index)
  }
  function accept(value: string) {
    pending[step] = value
    if (sequence && step < 2) {
      paintStep(step + 1)
      return
    }
    picker.close()
    parts = pending
    render()
    void run(async () => {
      await check()
    })
  }
  function paintStep(index: number) {
    step = index
    choices.replaceChildren()
    choices.classList.toggle('digits', step === 2)
    el('backPart').hidden = !sequence || !step
    el('partTitle').textContent =
      (sequence ? step + 1 + '/3 · ' : '') + t(titles[step])
    function update() {
      el('partPreview').textContent = pending
        .map((v, i) => (i === 2 ? v.padEnd(2, '_') : v || '…'))
        .join('-')
    }
    function option(label: string, click: () => void, icon?: string) {
      const b = document.createElement('button')
      b.textContent = label
      b.onclick = click
      if (icon) {
        const span = document.createElement('span')
        span.textContent = icon
        span.ariaHidden = 'true'
        b.prepend(span)
        b.setAttribute('aria-pressed', String(label === pending[step]))
      }
      choices.append(b)
      return b
    }
    picker.onkeydown = null
    if (step < 2) {
      const icons = step === 0 ? animalIcons : flavorIcons
      ;(step === 0 ? animals : colors).forEach((w, i) =>
        option(w, () => accept(w), icons[i]),
      )
    } else {
      pending[2] = ''
      function input(key: string) {
        if (key === 'Backspace') pending[2] = pending[2].slice(0, -1)
        else if (pending[2].length < 2) pending[2] += key
        update()
        ok.disabled = pending[2].length !== 2
      }
      for (const digit of '123456789') option(digit, () => input(digit))
      option('⌫', () => input('Backspace')).ariaLabel = t('Effacer')
      option('0', () => input('0'))
      const ok = option('✓', () => accept(pending[2]))
      ok.disabled = true
      ok.ariaLabel = t('Valider')
      picker.onkeydown = (e) => {
        if (/^[0-9]$/.test(e.key) || e.key === 'Backspace') {
          e.preventDefault()
          input(e.key)
        } else if (e.key === 'Enter' && !ok.disabled) {
          e.preventDefault()
          ok.click()
        }
      }
    }
    update()
    choices.querySelector('button')!.focus({ preventScroll: true })
    picker.scrollTop = 0
  }
  el('backPart').onclick = () => paintStep(step - 1)
  el('cancelPart').onclick = () => picker.close()
  el('manual').onclick = () => choose(0, true)
  fields.forEach((b, i) => (b.onclick = () => choose(i)))

  let checking = false
  const menuReady = () =>
    !open.hidden && !document.querySelector('dialog[open]')
  async function recheck() {
    if (
      hosted &&
      navigator.onLine &&
      player.local &&
      menuReady() &&
      !checking
    ) {
      checking = true
      const profile = player.local
      const alias = profile.alias
      try {
        const r = await player.available(alias)
        if (menuReady() && player.local === profile) {
          suspended = r.suspended
          if (player.pending && r.available && !r.suspended) {
            // Prevent editing while the pending reservation is being committed.
            open.setAttribute('disabled', '')
            const result = await player.confirm(profile, true)
            if (result !== 'taken' || !menuReady()) return
            taken.add(alias)
            show(true, 'Pseudo déjà pris.')
            return true
          }
          const expired =
            !player.pending && player.published?.alias === alias && !r.owned
          if (expired) player.forgetExpired(alias)
          if (!r.available) {
            taken.add(alias)
            show(true, 'Pseudo déjà pris.')
            return true
          }
          taken.delete(alias)
          if (expired) {
            show(true, 'Confirme ton pseudo pour continuer.')
            return true
          }
        }
      } catch {
        /* Local play survives an outage. */
      } finally {
        checking = false
        open.removeAttribute('disabled')
      }
    }
  }
  window.addEventListener('online', () => {
    if (dialog.open && !busy && parts.length && !picker.open && !deletion.open)
      void run(async () => {
        await check()
      })
    else void recheck()
  })
  return {
    translate,
    retry() {
      if (player.pending) void recheck()
    },
    usage: player.usage.bind(player),
    async start(ready: () => void) {
      afterStart = ready
      if (!player.local) {
        show(true)
        return
      }
      if (await recheck()) return
      afterStart = undefined
      ready()
    },
  }
}
