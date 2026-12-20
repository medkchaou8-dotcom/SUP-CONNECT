import assert from 'node:assert/strict'
import { IncomingMessage, ServerResponse } from 'node:http'
import { Duplex } from 'node:stream'
import { test } from 'node:test'
import { createApp } from '../server/app.js'
import { openDatabase } from '../server/database.js'
import { localDateTime } from '../client/src/services/format.js'

class MemorySocket extends Duplex {
  output = []
  remoteAddress = '127.0.0.1'
  _read() {}
  _write(chunk, _encoding, done) {
    this.output.push(Buffer.from(chunk))
    done()
  }
}

function createClient(app) {
  let cookie = ''
  return async function request(
    path,
    { method = 'GET', body, status = 200 } = {},
  ) {
    const socket = new MemorySocket()
    const req = new IncomingMessage(socket)
    const res = new ServerResponse(req)
    const payload =
      body === undefined ? null : Buffer.from(JSON.stringify(body))
    req.method = method
    req.url = '/api' + path
    req.headers = {
      host: 'localhost',
      ...(cookie ? { cookie } : {}),
      ...(payload
        ? {
            'content-type': 'application/json',
            'content-length': String(payload.length),
          }
        : {}),
    }
    res.assignSocket(socket)
    const finished = new Promise((resolve) => res.once('finish', resolve))
    if (payload) req.push(payload)
    req.push(null)
    app(req, res)
    let timer
    try {
      await Promise.race([
        finished,
        new Promise((_, reject) => {
          timer = setTimeout(
            () => reject(new Error(`Timed out: ${method} ${path}`)),
            3000,
          )
        }),
      ])
    } finally {
      clearTimeout(timer)
    }
    const setCookie = res.getHeader('set-cookie')
    if (setCookie)
      cookie = (Array.isArray(setCookie) ? setCookie[0] : setCookie).split(
        ';',
      )[0]
    const raw = Buffer.concat(socket.output).toString()
    const text = raw.slice(raw.indexOf('\r\n\r\n') + 4)
    const result = text ? JSON.parse(text) : null
    assert.equal(res.statusCode, status, `${method} ${path}: ${text}`)
    return result
  }
}

test('guest catalog, demo permissions, registration and manager actions', async () => {
  const db = openDatabase(':memory:')
  try {
    const app = createApp(db, {
      clientPath: '/nonexistent',
      mailer: { mode: 'local', async sendVerification() {} },
    })
    const guest = createClient(app)
    const student = createClient(app)
    const manager = createClient(app)
    assert.equal((await guest('/clubs')).clubs.length, 6)
    assert.equal((await guest('/events')).events.length, 7)
    assert.equal(
      (await guest('/clubs/ieee-supcom')).events[0].title,
      'Public Speaking Workshop',
    )
    await guest('/me/dashboard', { status: 401 })
    await student('/auth/login', {
      method: 'POST',
      body: { email: 'student@supconnect.test', password: 'CampusDemo2026!' },
    })
    await manager('/auth/login', {
      method: 'POST',
      body: { email: 'manager@supconnect.test', password: 'CampusDemo2026!' },
    })
    assert.deepEqual(
      (await manager('/me/dashboard')).managedClubs.map((c) => c.name),
      ['SC²'],
    )
    await student('/manage/sc2-club', { status: 403 })
    await manager('/manage/tech-club', { status: 403 })
    assert.equal((await manager('/manage/sc2-club')).club.name, 'SC²')
    await student('/clubs/sc2-club/membership', { method: 'POST', body: {} })
    const booked = await student('/events/ctf-war/registration', {
      method: 'POST',
      body: {},
    })
    assert.equal(booked.event.title, 'CTF War')
    assert.ok(
      (await student('/me/dashboard')).registrations.some(
        (e) => e.slug === 'ctf-war',
      ),
    )
    await student('/events/ctf-war/registration', {
      method: 'DELETE',
    })
    const startsAt = localDateTime(new Date(Date.now() + 10 * 86400000))
    const endsAt = localDateTime(new Date(Date.now() + 10 * 86400000 + 7200000))
    const created = await manager('/manage/sc2-club/events', {
      method: 'POST',
      status: 201,
      body: {
        title: 'Security Lab',
        type: 'Workshop',
        startsAt,
        endsAt,
        location: 'SUP’COM',
        capacity: 25,
        description: 'Practice security puzzles together in a workshop.',
        coverId: 'ctf-event',
      },
    })
    const path = `/manage/sc2-club/events/${created.slug}`
    await student(`/events/${created.slug}/registration`, {
      method: 'POST',
      body: {},
    })
    const participants = (await manager(path + '/participants')).participants
    assert.equal(participants.length, 1)
    await manager(path + `/participants/${participants[0].id}`, {
      method: 'PATCH',
      body: { status: 'attended' },
    })
    assert.equal(
      (await manager(path + '/participants')).participants[0].status,
      'attended',
    )
    await manager(path, { method: 'DELETE', status: 204 })
    await guest(`/events/${created.slug}`, { status: 404 })
  } finally {
    db.close()
  }
})
