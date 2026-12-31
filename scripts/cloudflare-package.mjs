import { createBLAKE3 } from 'hash-wasm'
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { extname, join } from 'node:path'

const hasher = await createBLAKE3()
const types = {
  html: 'text/html',
  txt: 'text/plain',
  js: 'application/javascript',
  css: 'text/css',
  mp3: 'audio/mpeg',
  png: 'image/png',
  webmanifest: 'application/manifest+json',
}
const publicFile =
  /^(?:404\.html|index\.html|LICENSE-(?:qr|three)\.txt|manifest\.webmanifest|raton-(?:192|512)\.png|sw\.js|assets\/[\w.-]+\.(?:css|js|mp3))$/

// Copy only deployable files. A later build must not change a pending transfer.
export function prepareConnector(root, temp, version) {
  const directory = mkdtempSync(join(tmpdir(), 'raton-mcp-' + version + '-'))
  try {
    const dist = join(root, 'dist')
    mkdirSync(join(directory, 'dist/assets'), { recursive: true })
    const assets = []
    function collect(folder) {
      for (const entry of readdirSync(join(dist, folder), {
        withFileTypes: true,
      })) {
        const name = folder + entry.name
        if (entry.isDirectory() && name === 'assets') {
          collect('assets/')
          continue
        }
        if (
          !entry.isFile() ||
          (name !== '_routes.json' && !publicFile.test(name))
        )
          throw Error('Fichier hors catalogue public dans dist : ' + name)
        const path = join(directory, 'dist', name)
        copyFileSync(join(dist, name), path)
        if (name === '_routes.json') continue
        const data = readFileSync(path)
        const ext = extname(name).slice(1)
        // Same input and truncation as Wrangler Pages 4.177.
        const hash = hasher
          .init()
          .update(data.toString('base64'))
          .update(ext)
          .digest('hex')
          .slice(0, 32)
        assets.push({
          name: '/' + name,
          path,
          contentType: types[ext],
          sizeInBytes: data.length,
          hash,
        })
      }
    }
    collect('')
    copyFileSync(join(temp, 'duo/worker.js'), join(directory, 'worker.js'))
    for (const name of ['functions.bundle', 'routing.json'])
      copyFileSync(join(temp, name), join(directory, name))
    writeFileSync(join(directory, 'assets.json'), JSON.stringify(assets))
    return directory
  } catch (error) {
    rmSync(directory, { force: true, recursive: true })
    throw error
  }
}
