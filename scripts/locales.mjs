import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const placeholders = (s) =>
  s
    .match(/\{\d+\}/g)
    ?.sort()
    .join() ?? ''

// Codes are filenames. Order is independent of the filesystem and of spelling.
export function readLocales(root) {
  const dir = join(root, 'content/i18n')
  const locales = readdirSync(dir)
    .filter((name) => name.endsWith('.json'))
    .sort()
    .map((name) => {
      const code = name.slice(0, -5)
      const path = 'content/i18n/' + name
      let data
      try {
        data = JSON.parse(readFileSync(join(dir, name), 'utf8'))
      } catch (error) {
        throw Error(path + ' · ' + error.message)
      }
      if (
        !/^[a-z]{2,3}(-[a-z0-9]+)*$/.test(code) ||
        typeof data?.name !== 'string' ||
        !data.name.trim() ||
        !Number.isSafeInteger(data.order) ||
        data.order < 0
      )
        throw Error(path + ' · invalid language code, name or order')
      return { ...data, code, path }
    })
    .sort((a, b) => a.order - b.order)
  if (locales[0]?.code !== 'fr')
    throw Error('content/i18n/fr.json · missing default language')
  for (const [i, locale] of locales.entries()) {
    if (i && locale.order === locales[i - 1].order)
      throw Error(locale.path + ' · duplicate order')
    for (const section of ['game', 'catalog', 'dashboard']) {
      const rows = locale[section]
      if (!rows || typeof rows !== 'object' || Array.isArray(rows))
        throw Error(locale.path + ' · ' + section)
      for (const [key, value] of Object.entries(rows)) {
        if (
          !/^[a-z][a-zA-Z0-9]*(\.[a-zA-Z][a-zA-Z0-9]*)+$/.test(key) ||
          typeof value !== 'string' ||
          !value.trim()
        )
          throw Error(locale.path + ' · invalid ' + section + '.' + key)
      }
    }
  }
  return locales
}

export function translatedRows(locales, section, keys, local = new Map()) {
  const expected = new Set(keys)
  for (const locale of locales) {
    for (const key of Object.keys(locale[section])) {
      if (!expected.has(key))
        throw Error(locale.path + ' · unused ' + section + '.' + key)
    }
  }
  return [...expected].map((key) => {
    const row = locales.map(({ code, path, [section]: source }) => {
      const extra = local.get(key)?.[code]
      if (extra !== undefined && source[key] !== undefined)
        throw Error(path + ' · duplicate ' + key)
      const value = source[key] ?? extra
      if (typeof value !== 'string' || !value.trim())
        throw Error(path + ' · missing ' + section + '.' + key)
      return value
    })
    for (const [i, text] of row.entries()) {
      if (placeholders(text) !== placeholders(row[0]))
        throw Error(locales[i].path + ' · placeholders ' + key)
    }
    return [key, row]
  })
}
