import { spawn } from 'node:child_process'
import { setTimeout } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'

const vite = fileURLToPath(
  new URL('./node_modules/vite/bin/vite.js', import.meta.url),
)
try {
  process.loadEnvFile('.env')
} catch (e) {
  if (e.code !== 'ENOENT') throw e
}
process.env.SUPCONNECT_DEV_ORIGIN = 'http://127.0.0.1:5173'
const port = process.env.PORT || 3001
const children = new Set()
let stopping = false

function stop(code) {
  if (stopping) return
  stopping = true
  process.exitCode = code
  for (const child of children) child.kill()
}

function launch(args) {
  const child = spawn(process.execPath, args, { stdio: 'inherit' })
  children.add(child)
  child.on('exit', (code) => {
    children.delete(child)
    stop(code ?? 1)
  })
  child.on('error', (error) => {
    console.error(error.message)
    stop(1)
  })
}

process.on('SIGINT', () => stop(0))
process.on('SIGTERM', () => stop(0))

launch(['--watch', 'server/index.js'])
for (let attempt = 0; attempt < 100 && !stopping; attempt++) {
  const ready = await fetch(`http://127.0.0.1:${port}/api/health`, {
    signal: AbortSignal.timeout(250),
  }).then(
    (response) => response.ok,
    () => false,
  )
  if (stopping) break
  if (ready) {
    launch([vite, '--config', 'client/vite.config.js'])
    break
  }
  if (attempt === 99) {
    console.error(
      'The Node API did not become ready. Check the server output above.',
    )
    stop(1)
    break
  }
  await setTimeout(120)
}
