import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createApp } from './app.js'
import { openDatabase } from './database.js'

try {
  process.loadEnvFile(fileURLToPath(new URL('../.env', import.meta.url)))
} catch (e) {
  if (e.code !== 'ENOENT') throw e
}
const defaultPath = fileURLToPath(
  new URL('../server/data/supconnect.sqlite', import.meta.url),
)
const dbPath = process.env.DATA_FILE
  ? resolve(process.env.DATA_FILE)
  : defaultPath
const demoAccounts = process.env.DEMO_ACCOUNTS !== '0'
const db = openDatabase(dbPath, demoAccounts)
const app = createApp(db, {
  secureCookies: process.env.COOKIE_SECURE === '1',
  demoAccounts,
})
const port = Number(process.env.PORT || 3001)
const host = process.env.HOST || '127.0.0.1'

const server = app.listen(port, host, (error) => {
  if (error) {
    console.error(
      `SUP’CONNECT could not start on ${host}:${port}: ${error.message}`,
    )
    db.close()
    process.exitCode = 1
    return
  }
  console.log(`SUP’CONNECT server: http://${host}:${server.address().port}`)
})

function close() {
  server.close(() => db.close())
}

process.once('SIGINT', close)
process.once('SIGTERM', close)
