import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { test } from 'node:test'
import { createApp } from '../server/app.js'
import { openDatabase } from '../server/database.js'

async function fixture(t, dbPath = ':memory:', options) {
  const db = openDatabase(dbPath)
  const links = new Map()
  const mailer = {
    mode: 'local',
    async sendVerification(to, link) {
      links.set(to, link)
    },
  }
  const server = createApp(db, { mailer, ...options }).listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve))
    db.close()
  })
  const base = `http://127.0.0.1:${server.address().port}/api`
  function client() {
    let cookie = ''
    return async function request(
      path,
      { method = 'GET', body, status = 200 } = {},
    ) {
      const headers = cookie ? { cookie } : {}
      if (body !== undefined) headers['Content-Type'] = 'application/json'
      const response = await fetch(base + path, {
        method,
        headers,
        body: JSON.stringify(body),
      })
      const setCookie = response.headers.get('set-cookie')
      if (setCookie) cookie = setCookie.split(';')[0]
      const result =
        response.status === 204
          ? null
          : response.headers.get('content-type')?.includes('text/calendar')
            ? await response.text()
            : await response.json()
      assert.equal(response.status, status, JSON.stringify(result))
      return result
    }
  }
  const verify = (request, email) =>
    request(
      '/auth/verification/confirm',
      post({ token: new URL(links.get(email)).hash.slice(7) }),
    )
  return { client, db, base, verify }
}

const password = 'CampusDemo2026!'
const post = (body = {}, status = 200) => ({ method: 'POST', body, status })
const patch = (body, status = 200) => ({ method: 'PATCH', body, status })
const remove = (status = 200) => ({ method: 'DELETE', status })

test('public catalog and validated contact form', async (t) => {
  const { client, db } = await fixture(t)
  const guest = client()
  const { clubs, categories } = await guest('/clubs')
  assert.equal(clubs.length, 6)
  assert.ok(categories.includes('Technology'))
  const { club, events } = await guest('/clubs/tech-club')
  assert.equal(club.name, 'Tech Club')
  assert.equal(events[0].slug, 'python-workshop')
  assert.equal((await guest('/events')).events.length, 7)
  assert.equal((await guest('/events/python-workshop')).available, 49)
  await guest('/clubs/missing', { status: 404 })
  await guest('/me/dashboard', { status: 401 })
  await guest('/clubs/tech-club/membership', post({}, 401))
  await guest(
    '/contact',
    post(
      {
        name: 'Visitor',
        email: 'invalid',
        message: 'I have a question about student clubs.',
      },
      400,
    ),
  )
  await guest(
    '/contact',
    post(
      {
        name: 'Visitor',
        email: 'visitor@example.test',
        message: 'I have a question about student clubs.',
      },
      201,
    ),
  )
  assert.equal(
    db.prepare('SELECT COUNT(*) AS count FROM contact_messages').get().count,
    1,
  )
})

test('account, profile, memberships and registrations persist in SQLite', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'supconnect-test-'))
  const dbPath = join(directory, 'test.sqlite')
  try {
    await t.test('create and update account', async (subtest) => {
      const { client, verify } = await fixture(subtest, dbPath)
      const student = client()
      const account = {
        name: 'New Student',
        email: 'new@example.test',
        password,
      }
      const { user } = await student('/auth/register', post(account, 201))
      await verify(student, account.email)
      assert.equal(user.email, account.email)
      assert.equal(user.password_hash, undefined)
      await student(
        '/auth/register',
        post({ ...account, email: 'NEW@example.test' }, 409),
      )
      await student(
        '/me/profile',
        patch({
          name: 'Updated Student',
          program: 'Telecommunications',
          bio: 'I enjoy robotics.',
        }),
      )
      await student('/clubs/green-club/membership', post())
      await student('/clubs/green-club/membership', post())
      await student('/events/campus-planting-day/registration', post())
      await student('/events/campus-planting-day/registration', post())
      const dashboard = await student('/me/dashboard')
      assert.deepEqual(
        dashboard.clubs.map((club) => club.slug),
        ['green-club'],
      )
      assert.deepEqual(
        dashboard.registrations.map((event) => event.slug),
        ['campus-planting-day'],
      )
      assert.deepEqual(dashboard.managedClubs, [])
      await student('/auth/logout', post({}, 204))
      assert.equal((await student('/auth/session')).user, null)
    })

    await t.test('reopen data and reverse participation', async (subtest) => {
      const { client } = await fixture(subtest, dbPath)
      const student = client()
      await student(
        '/auth/login',
        post({ email: 'new@example.test', password: 'WrongPassword' }, 401),
      )
      await student(
        '/auth/login',
        post({ email: 'new@example.test', password }),
      )
      assert.equal(
        (await student('/me/dashboard')).user.name,
        'Updated Student',
      )
      assert.equal(
        (await student('/auth/session')).user.program,
        'Telecommunications',
      )
      await student('/clubs/green-club/membership', remove())
      await student('/events/campus-planting-day/registration', remove())
      const dashboard = await student('/me/dashboard')
      assert.equal(dashboard.clubs.length, 0)
      assert.equal(dashboard.registrations.length, 0)
    })
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})

test('per-club management, event capacity, attendance and deletion', async (t) => {
  const { client, verify } = await fixture(t)
  const student = client()
  const manager = client()
  const secondStudent = client()
  await student(
    '/auth/login',
    post({ email: 'student@supconnect.test', password }),
  )
  await manager(
    '/auth/login',
    post({ email: 'manager@supconnect.test', password }),
  )
  await secondStudent(
    '/auth/register',
    post(
      { name: 'Second Student', email: 'second@example.test', password },
      201,
    ),
  )
  await verify(secondStudent, 'second@example.test')
  await student('/manage/tech-club', { status: 403 })
  await manager('/manage/media-club', { status: 403 })
  await manager('/manage/tech-club/events/campus-photo-walk/participants', {
    status: 404,
  })
  assert.deepEqual(
    (await manager('/me/dashboard')).managedClubs.map((club) => club.slug),
    ['tech-club'],
  )

  const { club } = await manager('/manage/tech-club')
  await manager(
    '/manage/tech-club',
    patch({ ...club, tagline: 'Build robotics and software together.' }),
  )
  assert.equal(
    (await manager('/clubs/tech-club')).club.tagline,
    'Build robotics and software together.',
  )

  const date = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)
  const event = {
    title: 'API Test Workshop',
    type: 'Workshop',
    startsAt: `${date}T15:00`,
    endsAt: `${date}T17:00`,
    location: 'Innovation lab',
    capacity: 1,
    description: 'A small hands-on workshop for student builders.',
  }
  await manager(
    '/manage/tech-club/events',
    post({ ...event, endsAt: event.startsAt }, 400),
  )
  await manager(
    '/manage/tech-club/events',
    post({ ...event, coverId: 'garden' }, 400),
  )
  const created = await manager(
    '/manage/tech-club/events',
    post({ ...event, coverId: 'hardware' }, 201),
  )
  assert.equal(created.coverId, 'hardware')
  const registration = `/events/${created.slug}/registration`
  const managed = `/manage/tech-club/events/${created.slug}`
  await manager(managed, patch({ ...event, coverId: 'photo-walk' }, 400))
  assert.equal((await student(`/events/${created.slug}`)).coverId, 'hardware')
  assert.equal(created.startsAt, `${date}T14:00:00.000Z`)
  assert.equal((await student(registration, post())).event.available, 0)
  await secondStudent(registration, post({}, 409))
  const { participants } = await manager(`${managed}/participants`)
  assert.equal(participants.length, 1)
  assert.equal(participants[0].email, 'student@supconnect.test')
  await manager(
    `${managed}/participants/${participants[0].id}`,
    patch({ status: 'attended' }),
  )
  assert.equal(
    (await student('/me/dashboard')).registrations.find(
      (item) => item.id === created.id,
    ).registrationStatus,
    'attended',
  )
  const updated = await manager(
    managed,
    patch({ ...event, title: 'Updated workshop' }),
  )
  assert.equal(updated.coverId, 'hardware') // Existing clients can omit the photo.
  const reset = await manager(
    managed,
    patch({ ...event, title: updated.title, coverId: null }),
  )
  assert.equal(reset.coverId, null)
  assert.equal(
    (await student(`/events/${created.slug}`)).title,
    'Updated workshop',
  )
  await manager(managed, remove(204))
  await student(`/events/${created.slug}`, { status: 404 })
  assert.ok(
    !(await student('/me/dashboard')).registrations.some(
      (item) => item.id === created.id,
    ),
  )
})

test('opening a legacy SQLite database preserves event and attendance data', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'supconnect-migration-'))
  t.after(() => rm(directory, { recursive: true, force: true }))
  const file = join(directory, 'older.sqlite')
  const old = openDatabase(file)
  // Reproduce the schema from before the planner and community features.
  for (const row of old
    .prepare(
      "SELECT name FROM sqlite_schema WHERE type='trigger' AND name LIKE 'nt_%'",
    )
    .all())
    old.exec('DROP TRIGGER ' + row.name)
  for (const table of [
    'saved_events',
    'notifications',
    'officer_photos',
    'club_officers',
    'profile_photos',
    'event_teasers',
    'email_verifications',
  ])
    old.exec('DROP TABLE ' + table)
  old.exec(
    'ALTER TABLE users DROP COLUMN email_verified_at; ALTER TABLE users DROP COLUMN portrait',
  )
  old.exec('ALTER TABLE events DROP COLUMN cover_id')
  old
    .prepare('UPDATE events SET location = ? WHERE slug = ?')
    .run('Old lab', 'python-workshop')
  old.exec("UPDATE registrations SET status = 'attended'")
  const attendance = old
    .prepare(
      "SELECT COUNT(*) AS count FROM registrations WHERE status = 'attended'",
    )
    .get().count
  assert.ok(attendance > 0)
  old.close()

  const upgraded = openDatabase(file)
  try {
    const event = upgraded
      .prepare('SELECT location, cover_id FROM events WHERE slug = ?')
      .get('python-workshop')
    assert.equal(
      upgraded.prepare('SELECT COUNT(*) AS n FROM saved_events').get().n,
      0,
    )
    assert.equal(event.location, 'Old lab')
    assert.equal(event.cover_id, null)
    assert.equal(
      upgraded
        .prepare(
          "SELECT COUNT(*) AS count FROM registrations WHERE status = 'attended'",
        )
        .get().count,
      attendance,
    )
    upgraded
      .prepare('UPDATE events SET cover_id = ? WHERE slug = ?')
      .run('hardware', 'python-workshop')
  } finally {
    upgraded.close()
  }
  const reopened = openDatabase(file)
  try {
    assert.equal(
      reopened
        .prepare('SELECT cover_id FROM events WHERE slug = ?')
        .get('python-workshop').cover_id,
      'hardware',
    )
  } finally {
    reopened.close()
  }
})

test('production serves the Vue entry page on direct route loads', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), '.supconnect-web-'))
  t.after(() => rm(directory, { recursive: true, force: true }))
  const html = '<!doctype html><div id="app"></div>'
  await writeFile(join(directory, 'index.html'), html)
  const { base } = await fixture(t, ':memory:', { clientPath: directory })

  for (const path of ['/', '/clubs/tech-club', '/dashboard/manage/tech-club']) {
    const response = await fetch(new URL(path, base))
    assert.equal(response.status, 200, path)
    assert.equal(await response.text(), html)
  }
  assert.equal((await fetch(new URL('/images/missing.webp', base))).status, 404)
  assert.equal((await fetch(new URL('/api/missing', base))).status, 404)
})

test('production compresses text and caches hashed assets', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'supconnect-cache-'))
  t.after(() => rm(directory, { recursive: true, force: true }))
  const { mkdir } = await import('node:fs/promises')
  await mkdir(join(directory, 'assets'))
  await writeFile(
    join(directory, 'index.html'),
    '<!doctype html><p>SUPCONNECT</p>',
  )
  await writeFile(
    join(directory, 'assets', 'example-ab123.js'),
    '// example bundle\n'.repeat(500),
  )
  const { base } = await fixture(t, ':memory:', { clientPath: directory })
  const asset = await fetch(new URL('/assets/example-ab123.js', base), {
    headers: { 'Accept-Encoding': 'gzip' },
  })
  assert.equal(asset.status, 200)
  assert.equal(asset.headers.get('content-encoding'), 'gzip')
  assert.match(asset.headers.get('cache-control'), /immutable/)
  assert.equal(
    (await asset.text()).length,
    '// example bundle\n'.repeat(500).length,
  )
  const html = await fetch(new URL('/', base))
  assert.equal(html.headers.get('cache-control'), 'no-cache')
  const api = await fetch(new URL('/api/clubs', base))
  assert.equal(api.headers.get('cache-control'), 'no-store')
})

test('a private planner keeps bookmarks separate from registrations and exports each upcoming event once', async (t) => {
  const { client } = await fixture(t)
  const student = client(),
    manager = client(),
    guest = client()
  const path = '/me/planner/campus-photo-walk'
  await guest(path, post({}, 401))
  await guest('/me/planner/calendar', { status: 401 })
  await student(
    '/auth/login',
    post({ email: 'student@supconnect.test', password }),
  )
  await manager(
    '/auth/login',
    post({ email: 'manager@supconnect.test', password }),
  )
  const seats = (await guest('/events/campus-photo-walk')).available
  await student(path, post({}, 204))
  await student(path, post({}, 204))
  assert.equal((await guest('/events/campus-photo-walk')).available, seats)
  assert.deepEqual(
    (await student('/me/dashboard')).savedEvents.map((e) => e.slug),
    ['campus-photo-walk'],
  )
  assert.deepEqual((await manager('/me/dashboard')).savedEvents, [])
  await student('/events/campus-photo-walk/registration', post())
  const cal = await student('/me/planner/calendar')
  assert.equal((cal.match(/BEGIN:VEVENT/g) || []).length, 2)
  assert.equal(
    (cal.match(/UID:campus-photo-walk@supconnect.test/g) || []).length,
    1,
  )
  const single = await guest('/calendar/event/campus-photo-walk')
  assert.match(single, /DTSTART:\d{8}T\d{6}Z/)
  assert.equal((single.match(/BEGIN:VEVENT/g) || []).length, 1)
  await student(path, remove(204))
  assert.ok(
    (await student('/me/dashboard')).registrations.some(
      (e) => e.slug === 'campus-photo-walk',
    ),
  )
  await student('/me/planner/python-workshop', post({}, 204))
  await manager('/manage/tech-club/events/python-workshop', remove(204))
  assert.deepEqual((await student('/me/dashboard')).savedEvents, [])
  assert.doesNotMatch(
    await student('/me/planner/calendar'),
    /UID:python-workshop/,
  )
})

test('calendar text escapes multiline values and folds Unicode without splitting characters', async () => {
  const { calendarFile } = await import('../server/planner.js')
  const file = calendarFile([
    {
      slug: 'type-study',
      startsAt: '2026-10-09T15:00:00Z',
      endsAt: '2026-10-09T16:00:00Z',
      title: 'Design, type; print',
      clubName: 'Art Club',
      location: 'Studio',
      description: 'A café\n' + 'é'.repeat(150),
    },
  ])
  const lines = file.split('\r\n')
  assert.ok(lines.every((line) => Buffer.byteLength(line) <= 75))
  assert.ok(lines.some((line) => line.startsWith(' ')))
  const unfolded = file.replaceAll('\r\n ', '')
  assert.ok(unfolded.includes('SUMMARY:Design\\, type\\; print'))
  assert.ok(unfolded.includes('A café\\n' + 'é'.repeat(150)))
})
