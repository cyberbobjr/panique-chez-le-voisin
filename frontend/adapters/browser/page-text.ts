import { t, setLanguage, languages, languageNames, help, textKey } from './i18n'
import { $ } from './dom'
import type { StoragePort } from '../../application/ports.ts'

const languageKey = 'panique-language'

// The language picker is a modal list of the six languages. The choice is stored for the next visit.
export function setupLanguages({
  storage,
  onChange,
}: {
  storage: StoragePort
  onChange: () => void
}) {
  const button = $('#language') as HTMLButtonElement
  const picker = $('#languages') as HTMLDialogElement
  const names: Record<string, string> = languageNames
  for (const code of languages) {
    const option = document.createElement('button')
    option.lang = option.value = code
    option.textContent = names[code]
    option.onclick = () => {
      picker.close()
      if (code === button.value) return
      button.value = setLanguage(code)
      storage.write(languageKey, code)
      onChange()
    }
    $('#choices').append(option)
  }
  button.onclick = () => {
    picker.showModal()
    picker.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus()
  }
  $('#dismissLanguages').onclick = () => picker.close()
  button.value = setLanguage(storage.read(languageKey) || navigator.language)
}

export type TextPorts = {
  touch: boolean
  identity: { translate(): void }
  updates: { translate(): void }
  news: { translate(): void }
  sound: { updateButton(): void }
  session: { readonly invalidSave: boolean }
}

// Writes every text of the page in the current language.
export function createTranslator({ touch, identity, updates, news, sound, session }: TextPorts) {
  const staticText = [...document.querySelectorAll<HTMLElement>('[data-i18n]')]
  const aria = [...document.querySelectorAll<HTMLElement>('[data-aria]')]
  const names: Record<string, string> = languageNames
  return function translate() {
    const language = $('#language') as HTMLButtonElement
    const picker = $('#languages') as HTMLDialogElement
    document.documentElement.lang = language.value
    identity.translate()
    $('#duo').textContent = t('room.play')
    language.textContent = '🌐 ' + names[language.value] + ' ▾'
    language.ariaLabel = t('menu.language') + ' · ' + names[language.value]
    $('#languageTitle').textContent = '🌐 ' + t('menu.language')
    for (const button of picker.querySelectorAll<HTMLButtonElement>(
      '#choices button',
    ))
      button.setAttribute('aria-pressed', String(button.value === language.value))
    for (const el of staticText) el.textContent = t(textKey(el.dataset.i18n))
    for (const el of aria)
      el.setAttribute('aria-label', t(textKey(el.dataset.aria)))
    for (const link of document.querySelectorAll<HTMLAnchorElement>('#links a')) {
      link.title = t('links.newTab')
      link.ariaLabel = link.firstChild!.textContent!.trim() + ' · ' + link.title
    }
    updates.translate()
    news.translate()
    sound.updateButton()
    document.title = t('game.title') + ' ' + t('game.subtitle')
    const movement = touch ? t('controls.move') : t('hud.keys')
    const action =
      t(touch ? 'controls.touch' : 'controls.keyboard') +
      ' ' +
      t('controls.action')
    $('#instructions').replaceChildren(
      ...[movement, action, ...help.map((k) => t(k)), t('duel.invite')].map(
        (v) => {
          const p = document.createElement('p')
          p.textContent = v
          return p
        },
      ),
    )
    $('#saveError').textContent = t(
      session.invalidSave ? 'save.invalid' : 'save.unavailable',
    )
  }
}
