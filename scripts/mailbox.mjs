import { readdir, readFile } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { fileURLToPath } from 'node:url'

try {
  process.loadEnvFile('.env')
} catch (e) {
  if (e.code !== 'ENOENT') throw e
}
const folder = resolve(
  process.env.MAILBOX_DIR ||
    fileURLToPath(new URL('../server/data/mailbox/', import.meta.url)),
)
const files = await readdir(folder).catch((e) => {
  if (e.code === 'ENOENT') return []
  throw e
})
const address = process.argv[2]?.trim().toLowerCase()
let count = 0
for (const file of files
  .filter((f) => f.endsWith('.eml'))
  .sort()
  .reverse()) {
  const message = (await readFile(join(folder, file), 'utf8'))
    .replace(/=\r?\n/g, '')
    .replaceAll('=3D', '=')
  const recipient = message.match(/^To: (.+)$/im)?.[1].trim()
  if (!recipient || (address && recipient.toLowerCase() !== address)) continue
  const link = message.match(
    /https?:\/\/[^\s<>]+\/verify-email#token=[a-f0-9]{64}/,
  )?.[0]
  console.log(
    '\n' +
      new Date(Number(file.split('-')[0])).toLocaleString() +
      ' · ' +
      recipient +
      '\n' +
      (link || join(folder, file)),
  )
  if (++count === 8) break
}
if (!count)
  console.log(
    'No matching local verification messages. Register on the site first. With SMTP configured, check the recipient’s email inbox.',
  )
