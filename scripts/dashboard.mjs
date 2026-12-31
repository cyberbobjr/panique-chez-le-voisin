import { build } from 'vite'
import { readFileSync, writeFileSync } from 'node:fs'
const [bundle] = await build({
  publicDir: false,
  build: { write: false, lib: { entry: 'dashboard/main.ts', formats: ['es'] } },
})
const code = bundle.output[0].code.replaceAll('</script', '<\\/script')
const html = readFileSync('dashboard/index.html', 'utf8').replace(
  '/*APP*/',
  () => code,
)
writeFileSync(
  'server/dashboard.generated.ts',
  'export default ' + JSON.stringify(html) + '\n',
)
