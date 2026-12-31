import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
const html = readFileSync('dist/index.html', 'utf8')
const asset = (ext) =>
  readFileSync(
    'dist/' +
      html.match(new RegExp('(?:href|src)="/(assets/[^"]+\\.' + ext + ')"'))[1],
    'utf8',
  )
const standalone = html
  .replace(/<link rel="(?:manifest|apple-touch-icon)"[^>]*>/g, '')
  .replace(/<script[^>]*><\/script>/, '')
  .replace(
    /<link rel="stylesheet"[^>]*>/,
    () => '<style>' + asset('css') + '</style>',
  )
  .replace(
    '</body>',
    () =>
      '<script type="module">' +
      asset('js').replaceAll('</script', '<\\/script') +
      '</script></body>',
  )
if (standalone.includes('/assets/accueil')) throw Error('Missing cover')
if ((standalone.match(/src="data:audio\/mpeg;base64,/g) || []).length !== 3)
  throw Error('Les trois musiques doivent être intégrées au fichier autonome.')
const license = readFileSync('node_modules/three/LICENSE', 'utf8')
writeFileSync('dist/LICENSE-three.txt', license)
const qrLicenses = [
  'qrcode/license',
  'qr-scanner/LICENSE',
  'dijkstrajs/LICENSE.md',
]
  .map((path) => path + '\n' + readFileSync('node_modules/' + path, 'utf8'))
  .join('\n')
writeFileSync('dist/LICENSE-qr.txt', qrLicenses)
writeFileSync(
  'Panique.html',
  standalone + '\n<!--\n' + license + '\n' + qrLicenses + '\n-->',
)
// Pages serves each track separately. The portable HTML above stays self-contained.
const web = html.replace(/src="data:audio\/mpeg;base64,([^"]+)"/g, (_, base64) => {
  const bytes = Buffer.from(base64, 'base64')
  const id = createHash('sha256').update(bytes).digest('hex').slice(0, 16)
  const path = '/assets/music-' + id + '.mp3'
  writeFileSync('dist' + path, bytes)
  return 'src="' + path + '"'
})
writeFileSync('dist/index.html', web)
const files = [
  '/',
  '/manifest.webmanifest',
  '/raton-192.png',
  '/raton-512.png',
  ...[...web.matchAll(/(?:href|src)="(\/assets\/[^"]+)"/g)].map((m) => m[1]),
]
const hash = createHash('sha256')
for (const path of files)
  hash.update(readFileSync('dist' + (path === '/' ? '/index.html' : path)))
const template = readFileSync('scripts/sw.js', 'utf8')
hash.update(template)
const sw = template
  .replace(
    '__RELEASE__',
    JSON.parse(readFileSync('package.json', 'utf8')).version,
  )
  .replace('__VERSION__', hash.digest('hex').slice(0, 16))
  .replace('__FILES__', JSON.stringify(files))
writeFileSync('dist/sw.js', sw)
