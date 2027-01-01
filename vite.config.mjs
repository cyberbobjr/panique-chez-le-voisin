import { resolve, sep } from 'node:path'
import { generate } from './scripts/catalogs.mjs'

export default {
  plugins: [
    {
      name: 'content-catalogs',
      async configResolved() {
        await generate()
      },
      configureServer(server) {
        const root = resolve('content') + sep
        let timer,
          pending = Promise.resolve()
        server.watcher.on('all', (event, file) => {
          if (!file.startsWith(root) || !/\.(ts|json)$/.test(file)) return
          clearTimeout(timer)
          timer = setTimeout(() => {
            pending = pending
              .then(() => generate())
              .catch((error) => {
                server.config.logger.error(error.message)
                server.ws.send({
                  type: 'error',
                  err: { message: error.message, stack: error.stack },
                })
              })
          }, 75)
        })
      },
    },
  ],
}
