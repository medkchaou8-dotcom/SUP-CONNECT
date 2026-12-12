import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:net'
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createApp } from '../server/app.js'
import { openDatabase } from '../server/database.js'
import { createMailer } from '../server/mail.js'

const demoPassword = 'CampusDemo2026!'
const address = 'member@example.test'
async function project(t, mailer) {
  const db = openDatabase(':memory:')
  const server = createApp(db, {
    mailer,
    publicOrigin: 'https://students.example.test',
  }).listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve))
    db.close()
  })
  const base = 'http://127.0.0.1:' + server.address().port + '/api'
  function client() {
    let cookie = ''
    return async function send(
      path,
      method = 'GET',
      body,
      expected = 200,
      options = {},
    ) {
      const headers = { ...options, ...(cookie ? { cookie } : {}) }
      if (body !== undefined && !Buffer.isBuffer(body)) {
        headers['Content-Type'] = 'application/json'
        body = JSON.stringify(body)
      }
      const response = await fetch(base + path, { method, headers, body })
      const next = response.headers.get('set-cookie')
      if (next) cookie = next.split(';')[0]
      if (response.status !== expected)
        assert.fail(
          method +
            ' ' +
            path +
            ': ' +
            response.status +
            ' ' +
            (await response.text()),
        )
      return response
    }
  }
  return { db, client }
}
function form(email = address) {
  return { name: 'Test Student', email, password: demoPassword }
}
async function login(send, account) {
  return (
    await send('/auth/login', 'POST', {
      email: account + '@supconnect.test',
      password: demoPassword,
    })
  ).json()
}
const captured = { mode: 'local', async sendVerification() {} }
function getLink(message) {
  const decoded = message.replace(/=\r?\n/g, '').replaceAll('=3D', '=')
  const match = decoded.match(
    /https:\/\/students\.example\.test\/verify-email#token=([0-9a-f]{64})/,
  )
  assert.ok(
    match,
    'MIME message includes the confirmation link for the configured site',
  )
  return match[1]
}
test('a private local email verifies one address, expires, and cannot be reused', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'supconnect-mail-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const { db, client } = await project(t, createMailer({ MAILBOX_DIR: dir })),
    student = client(),
    guest = client()
  const account = await (
    await student('/auth/register', 'POST', form(), 201)
  ).json()
  assert.equal(account.delivery, 'local')
  assert.equal(account.user.emailVerified, null)
  assert.equal(account.token, undefined)
  await student('/clubs/green-club/membership', 'POST', {}, 403)
  await student('/events/idea-jam/registration', 'POST', {}, 403)
  await student('/auth/verification/resend', 'POST', {}, 429)
  const [file] = await readdir(dir)
  const message = await readFile(join(dir, file), 'utf8')
  assert.match(message, /To: member@example.test/)
  assert.match(message, /Content-Type: multipart\/alternative/)
  assert.match(message, /Content-Type: text\/plain/)
  assert.match(message, /Content-Type: text\/html/)
  const first = getLink(message)
  assert.ok(
    message
      .replace(/=\r?\n/g, '')
      .replaceAll('=3D', '=')
      .includes(
        `href="https://students.example.test/verify-email#token=${first}"`,
      ),
  )
  assert.notEqual(
    first,
    db.prepare('SELECT token_hash FROM email_verifications').get().token_hash,
  )
  db.prepare('UPDATE email_verifications SET expires_at=?').run(Date.now() - 1)
  await guest('/auth/verification/confirm', 'POST', { token: first }, 410)
  await student('/auth/verification/resend', 'POST', {})
  const secondFile = (await readdir(dir)).find((f) => f !== file)
  const current = getLink(await readFile(join(dir, secondFile), 'utf8'))
  const confirmed = await (
    await guest('/auth/verification/confirm', 'POST', { token: current })
  ).json()
  assert.equal(confirmed.verified, true)
  await guest('/auth/verification/confirm', 'POST', { token: current }, 410)
  assert.ok((await (await student('/auth/session')).json()).user.emailVerified)
  await student('/clubs/green-club/membership', 'POST', {})
  await student('/events/idea-jam/registration', 'POST', {})
  const inbox = await (await student('/me/notifications')).json()
  assert.deepEqual(
    inbox.items.map((n) => n.kind),
    ['event', 'club', 'account'],
  )
  await guest('/me/notifications', 'GET', undefined, 401)
})

test('a temporary email delivery failure can be retried with the same account', async (t) => {
  let link,
    attempts = 0
  const { client } = await project(t, {
    mode: 'smtp',
    async sendVerification(_to, url) {
      if (++attempts <= 2) throw new Error('Mailbox temporarily unavailable')
      link = url
    },
  })
  const user = client()
  const first = await (await user('/auth/register', 'POST', form(), 201)).json()
  assert.equal(first.delivery, 'failed')
  await user('/auth/verification/resend', 'POST', {}, 503)
  await user('/auth/verification/resend', 'POST', {})
  await user('/auth/verification/confirm', 'POST', {
    token: new URL(link).hash.slice(7),
  })
  assert.ok((await (await user('/me/dashboard')).json()).user.emailVerified)
})

// The relay binds to loopback. It exercises the real SMTP transport and records the envelope and MIME bytes.
async function relay(t) {
  const messages = [],
    recipients = []
  const smtp = createServer((socket) => {
    socket.setEncoding('utf8')
    socket.write('220 test.local ESMTP\r\n')
    let pending = '',
      inData = false,
      body = []
    socket.on('data', (chunk) => {
      pending += chunk
      for (let end; (end = pending.indexOf('\r\n')) !== -1;) {
        const line = pending.slice(0, end)
        pending = pending.slice(end + 2)
        if (inData) {
          if (line !== '.') {
            body.push(line)
            continue
          }
          messages.push(body.join('\r\n'))
          body = []
          inData = false
          socket.write('250 2.0.0 queued\r\n')
        } else if (/^EHLO|^HELO/i.test(line))
          socket.write('250-test.local\r\n250 8BITMIME\r\n')
        else if (/^RCPT TO:/i.test(line)) {
          recipients.push(line)
          socket.write('250 OK\r\n')
        } else if (/^DATA$/i.test(line)) {
          inData = true
          socket.write('354 End data\r\n')
        } else if (/^QUIT$/i.test(line)) socket.end('221 Bye\r\n')
        else socket.write('250 OK\r\n')
      }
    })
  })
  smtp.listen(0, '127.0.0.1')
  await once(smtp, 'listening')
  t.after(() => new Promise((resolve) => smtp.close(resolve)))
  return { port: smtp.address().port, messages, recipients }
}
test('sign-up sends a usable verification message over an actual SMTP connection', async (t) => {
  const smtp = await relay(t)
  const mail = createMailer({
    SMTP_HOST: '127.0.0.1',
    SMTP_PORT: String(smtp.port),
    MAIL_FROM: 'SUPCONNECT <campus@example.test>',
  })
  const { client } = await project(t, mail),
    student = client()
  const account = await (
    await student('/auth/register', 'POST', form(), 201)
  ).json()
  assert.equal(account.delivery, 'smtp')
  assert.deepEqual(smtp.recipients, ['RCPT TO:<member@example.test>'])
  const token = getLink(smtp.messages[0])
  await student('/auth/verification/confirm', 'POST', { token })
  await student('/events/idea-jam/registration', 'POST', {})
})

test('personal images are private, officers are public, and only the correct manager can replace a portrait', async (t) => {
  const { client } = await project(t, captured),
    student = client(),
    manager = client(),
    guest = client()
  await login(student, 'student')
  await login(manager, 'manager')
  const image = await readFile(
    new URL('../client/public/portraits/student.webp', import.meta.url),
  )
  const fileType = { 'Content-Type': 'image/webp' }
  const result = await (
    await student('/me/photo', 'PUT', image, 200, fileType)
  ).json()
  assert.ok(result.user.photoVersion)
  assert.deepEqual(
    Buffer.from(await (await student('/me/photo')).arrayBuffer()),
    image,
  )
  await guest('/me/photo', 'GET', undefined, 401)
  await manager('/me/photo', 'GET', undefined, 404)
  await student('/me/photo', 'PUT', Buffer.from('broken file'), 415, fileType)
  assert.equal(
    (await (await student('/me/photo', 'DELETE')).json()).user.photoVersion,
    null,
  )
  for (const club of (await (await guest('/clubs')).json()).clubs) {
    const roster = (await (await guest('/clubs/' + club.slug)).json()).officers
    assert.deepEqual(
      roster.map((p) => p.role),
      ['Chair', 'Vice Chair'],
    )
    for (const officer of roster)
      assert.ok(
        (
          await readFile(
            new URL(
              '../client/public/portraits/' + officer.portrait + '.webp',
              import.meta.url,
            ),
          )
        ).length > 1200,
      )
  }
  const officers = (await (await guest('/clubs/tech-club')).json()).officers,
    id = officers[0].id
  const path = '/manage/tech-club/officers/' + id
  await student(path, 'PATCH', { name: 'Tech Chair', role: 'Chair' }, 403)
  await manager(
    '/manage/media-club/officers/' + id + '/photo',
    'PUT',
    image,
    403,
    fileType,
  )
  const other = (await (await guest('/clubs/media-club')).json()).officers[0]
  await manager(
    '/manage/tech-club/officers/' + other.id + '/photo',
    'PUT',
    image,
    404,
    fileType,
  )
  await manager(path, 'PATCH', { name: 'Demo Editor', role: 'Secretary' })
  const uploaded = await (
    await manager(path + '/photo', 'PUT', image, 200, fileType)
  ).json()
  assert.ok(uploaded.officers[0].photoVersion)
  assert.equal(
    (await (await guest('/clubs/tech-club')).json()).officers[0].role,
    'Secretary',
  )
  assert.deepEqual(
    Buffer.from(
      await (await guest('/media/officers/' + id + '/photo')).arrayBuffer(),
    ),
    image,
  )
  await manager(path + '/photo', 'DELETE')
  await guest('/media/officers/' + id + '/photo', 'GET', undefined, 404)
})

test('uploaded teasers support seeking, a public player URL, and the original film after removal', async (t) => {
  const { client } = await project(t, captured),
    manager = client(),
    student = client(),
    guest = client()
  await login(manager, 'manager')
  await login(student, 'student')
  const events = (await (await guest('/events')).json()).events
  assert.equal(new Set(events.map((e) => e.teaser.src)).size, 7)
  for (const event of events) {
    assert.ok(event.teaser.captions.endsWith('.vtt'))
    assert.equal(event.teaser.seconds, 10)
  }
  const bytes = await readFile(
    new URL(
      '../client/public/media/teasers/python-workshop.mp4',
      import.meta.url,
    ),
  )
  const mime = { 'Content-Type': 'video/mp4' },
    path = '/manage/tech-club/events/python-workshop/teaser'
  await student(path, 'PUT', bytes, 403, mime)
  await manager(path, 'PUT', Buffer.from('incorrect'), 415, mime)
  await manager(path, 'PUT', bytes, 204, mime)
  const media = (await (await guest('/events/python-workshop')).json()).teaser
  assert.match(media.src, /^\/api\/media\/events\/python-workshop\/teaser\?v=/)
  const publicPath = media.src.slice(4)
  const head = await guest(publicPath, 'HEAD')
  assert.equal(Number(head.headers.get('content-length')), bytes.length)
  const partial = await guest(publicPath, 'GET', undefined, 206, {
    Range: 'bytes=8-45',
  })
  assert.deepEqual(
    Buffer.from(await partial.arrayBuffer()),
    bytes.subarray(8, 46),
  )
  await guest(publicPath, 'GET', undefined, 416, {
    Range: 'bytes=' + bytes.length + '-',
  })
  await manager(path, 'DELETE', undefined, 204)
  assert.equal(
    (await (await guest('/events/python-workshop')).json()).teaser.src,
    '/media/teasers/python-workshop.mp4',
  )
})

test('inbox updates reach the affected student, survive repeated actions, and stay private', async (t) => {
  const { client } = await project(t, captured),
    student = client(),
    manager = client()
  await login(student, 'student')
  await login(manager, 'manager')
  await student('/me/notifications/read-all', 'POST', {}, 204)
  const event = (await (await manager('/manage/tech-club')).json()).events.find(
    (e) => e.slug === 'python-workshop',
  )
  const target = '/manage/tech-club/events/' + event.slug
  const local = (v) =>
    new Date(new Date(v).getTime() + 3600000).toISOString().slice(0, 16)
  await manager(target, 'PATCH', {
    ...event,
    startsAt: local(event.startsAt),
    endsAt: local(event.endsAt),
    location: 'New electronics laboratory',
  })
  const participant = (await (await manager(target + '/participants')).json())
    .participants[0]
  await manager(target + '/participants/' + participant.id, 'PATCH', {
    status: 'attended',
  })
  const notes = (await (await student('/me/notifications')).json()).items
  const update = notes.find((n) => n.title === 'Event details updated')
  assert.ok(update)
  assert.ok(notes.some((n) => n.title === 'Attendance updated'))
  const read = '/me/notifications/' + update.id + '/read'
  await manager(read, 'POST', {}, 404)
  await student(read, 'POST', {}, 204)
  await student(read, 'POST', {}, 204)
  assert.ok(
    (await (await student('/me/notifications')).json()).items.find(
      (n) => n.id === update.id,
    ).readAt,
  )
  await manager(target, 'DELETE', undefined, 204)
  const inbox = await (await student('/me/notifications')).json()
  assert.ok(
    inbox.items.some(
      (n) => n.title === 'Event canceled' && n.link === '/events',
    ),
  )
  assert.ok(!inbox.items.some((n) => n.link === '/events/python-workshop'))
  await student('/me/notifications/read-all', 'POST', {}, 204)
  assert.equal(
    (await (await student('/me/notifications/unread')).json()).unread,
    0,
  )
})
