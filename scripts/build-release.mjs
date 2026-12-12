import { build } from 'esbuild'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
await mkdir(join(root, 'release'), { recursive: true })

// The distributed server needs only Node's built-in modules, including SQLite.
await build({
  absWorkingDir: root,
  entryPoints: ['server/index.js'],
  outfile: 'release/server.mjs',
  bundle: true,
  platform: 'node',
  target: 'node24',
  format: 'esm',
  legalComments: 'eof',
  banner: {
    js: "import { createRequire as makeRequire } from 'node:module'; const require = makeRequire(import.meta.url);",
  },
})
const lock = JSON.parse(await readFile(join(root, 'package-lock.json'), 'utf8'))
const notices = ['Third-party notices for the SUP’CONNECT distribution.']
for (const [path, record] of Object.entries(lock.packages)) {
  if (!path || record.dev) continue
  const dir = join(root, path)
  const files = await readdir(dir)
  const licenses = files.filter((f) =>
    /^(licen[cs]e|copying|ofl|notice)([.-]|$)/i.test(f),
  )
  notices.push(
    path.split('node_modules/').at(-1) +
      ' ' +
      record.version +
      ' (' +
      (record.license || 'See upstream license') +
      ')',
  )
  for (const file of licenses)
    notices.push(await readFile(join(dir, file), 'utf8'))
}
await writeFile(
  join(root, 'release', 'THIRD-PARTY.txt'),
  notices.join('\n\n') + '\n',
)
