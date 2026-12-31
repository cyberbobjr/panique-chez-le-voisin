import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
export function printCode(url) {
  try {
    require('qrcode-terminal').generate(url, { small: true })
  } catch {
    console.log('Saisis directement l’adresse affichée dans le navigateur.')
  }
}
import { createServer } from 'node:http'
import { networkInterfaces } from 'node:os'
import { readFileSync } from 'node:fs'

const gameURL = new URL('Panique.html', import.meta.url)
const addresses = Object.entries(networkInterfaces())
  .filter(([name]) => /^en\d+$/.test(name))
  .flatMap(([, interfaces]) => interfaces || [])
  .filter(
    ({ family, internal, address }) =>
      family === 'IPv4' &&
      !internal &&
      /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(address),
  )

export function serve(request, response) {
  if (request.url !== '/' || !['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(404)
    response.end()
    return
  }
  let game
  try {
    game = readFileSync(gameURL)
  } catch {
    response.writeHead(503)
    response.end('Jeu indisponible. Recharge la page.')
    return
  }
  response.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Length': game.length,
    'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff',
  })
  response.end(request.method === 'HEAD' ? undefined : game)
}
if (import.meta.main) {
  if (!addresses.length) {
    console.error(
      'Connecte le Mac au Wi-Fi de la tablette puis relance ce fichier.',
    )
    process.exitCode = 1
  }
  for (const { address } of addresses) {
    const server = createServer(serve)
    server.on('error', (error) => {
      console.error(
        error.code === 'EADDRINUSE'
          ? 'Le port 8173 est occupé. Vérifie si le jeu est déjà lancé.'
          : error.message,
      )
      process.exitCode = 1
    })
    server.listen(8173, address, () => {
      printCode('http://' + address + ':8173/')
      console.log(
        '\nPanique chez le voisin !\nSur la tablette connectée au même Wi-Fi, ouvre cette adresse dans Safari ou Chrome :\n\n  http://' +
          address +
          ':8173/\n\nSeul le jeu est partagé. Garde cette fenêtre ouverte pendant la partie.\nPour arrêter le partage, appuie sur Ctrl + C.\n',
      )
    })
  }
}
