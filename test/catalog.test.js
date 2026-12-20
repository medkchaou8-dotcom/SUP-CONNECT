import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { test } from 'node:test'
import { catalog } from '../server/catalog.js'
import { authentication } from '../server/auth.js'
import { emailVerification } from '../server/verification.js'
import { filterEvents } from '../client/src/services/eventFilters.js'
import { openDatabase } from '../server/database.js'
import { clubPhotos, eventPhoto } from '../shared/photos.js'

const withCatalog = (run) => {
  const db = openDatabase(':memory:')
  try {
    run(db, catalog(db))
  } finally {
    db.close()
  }
}

test('fresh catalog has the current clubs and events', () =>
  withCatalog((_db, data) => {
    assert.deepEqual(
      data.clubs().map(({ name }) => name),
      [
        'SUP’Robot',
        'Team SUP’COM',
        'SUP’Basket',
        'SC²',
        'Enactus SUP’COM',
        'IEEE SUP’COM',
      ],
    )
    assert.equal(data.events().length, 7)
    assert.equal(data.event('prototype-open-lab').clubName, 'IEEE SUP’COM')
    assert.equal(
      data.clubEvents(data.club('ieee-supcom').id)[0].title,
      'Public Speaking Workshop',
    )
    assert.equal(data.events().at(-1).slug, 'prototype-open-lab')
    assert.equal(
      data.event('supcom-forum').startsAt,
      '2026-12-31T15:00:00.000Z',
    )
    assert.equal(eventPhoto(data.event('campus-photo-walk')).id, 'photo-walk')
  }))

test('an event in progress stays ahead of finished events', () =>
  withCatalog((db, data) => {
    const now = Date.now()
    db.prepare(
      `INSERT INTO events
       (slug, club_id, title, type, starts_at, ends_at, location, capacity, description)
       VALUES (?, 4, 'Live Event', 'Competition', ?, ?, 'SUP’COM', 20, 'An event in progress.')`,
    ).run(
      'live-event',
      new Date(now - 3600000).toISOString(),
      new Date(now + 3600000).toISOString(),
    )
    assert.equal(data.events()[0].slug, 'live-event')
  }))

test('demo accounts and SC² management are seeded correctly', () =>
  withCatalog((db, data) => {
    const student = db
      .prepare("SELECT name FROM users WHERE email='student@supconnect.test'")
      .get()
    const manager = db
      .prepare(
        "SELECT id,name FROM users WHERE email='manager@supconnect.test'",
      )
      .get()
    assert.equal(student.name, 'Karim Mnasri')
    assert.equal(manager.name, 'Mohamed Kchaou')
    assert.deepEqual(
      data.managedClubs(manager.id).map(({ name }) => name),
      ['SC²'],
    )
    const cyber = data.club('sc2-club')
    assert.deepEqual(
      data.officers(cyber.id).map(({ name, role }) => [name, role]),
      [
        ['Mohamed Kchaou', 'Chair'],
        ['Salem Essid', 'Vice Chair'],
      ],
    )
  }))

test('referenced media files exist', () =>
  withCatalog((_db, data) => {
    for (const club of data.clubs())
      for (const photo of clubPhotos(club.theme)) {
        const file =
          photo.id === 'photo-walk'
            ? 'campus-photo-walk.png'
            : `${photo.id}.webp`
        assert.ok(existsSync(`client/public/images/${file}`), file)
      }
    for (const event of data.events()) {
      const photo = eventPhoto(event)
      const file =
        photo.id === 'photo-walk' ? 'campus-photo-walk.png' : `${photo.id}.webp`
      assert.ok(existsSync(`client/public/images/${file}`), file)
    }
    assert.ok(existsSync('client/public/media/teasers/campus-photo-walk.mp4'))
  }))

test('sign-in establishes a session and rejects an incorrect password', () => {
  const db = openDatabase(':memory:')
  try {
    const auth = authentication(db, {
      secureCookies: false,
      demoAccounts: true,
      verification: {},
      mailMode: 'local',
    })
    let cookie
    let responseBody
    const response = {
      cookie(_name, value) {
        cookie = value
        return this
      },
      json(value) {
        responseBody = value
        return this
      },
    }
    assert.throws(
      () =>
        auth.login(
          {
            headers: {},
            body: {
              email: 'student@supconnect.test',
              password: 'wrong-password',
            },
          },
          response,
        ),
      { status: 401 },
    )
    auth.login(
      {
        headers: {},
        body: { email: 'student@supconnect.test', password: 'CampusDemo2026!' },
      },
      response,
    )
    assert.equal(responseBody.user.name, 'Karim Mnasri')
    assert.match(cookie, /^[a-f0-9]{64}$/)
    auth.current(
      { headers: { cookie: `supconnect_session=${cookie}` } },
      response,
    )
    assert.equal(responseBody.user.name, 'Karim Mnasri')
  } finally {
    db.close()
  }
})

test('verification links are single-use and rate limited', async () => {
  const db = openDatabase(':memory:')
  try {
    const links = []
    const mail = {
      mode: 'local',
      async sendVerification(_to, link) {
        links.push(link)
      },
    }
    const verify = emailVerification(db, mail, 'http://127.0.0.1:3001')
    const user = db
      .prepare(
        "SELECT id,email FROM users WHERE email='student@supconnect.test'",
      )
      .get()
    db.prepare('UPDATE users SET email_verified_at=NULL WHERE id=?').run(
      user.id,
    )
    await verify.issue(user)
    await assert.rejects(() => verify.issue(user), { status: 429 })
    const token = new URL(links[0]).hash.slice('#token='.length)
    verify.confirm(token)
    assert.throws(() => verify.confirm(token), { status: 410 })
    assert.ok(
      db.prepare('SELECT email_verified_at FROM users WHERE id=?').get(user.id)
        .email_verified_at,
    )
  } finally {
    db.close()
  }
})

test('calendar filters exclude past events from the next seven days', () => {
  const now = new Date('2026-12-17T12:00:00.000Z')
  const event = (slug, start) => ({
    slug,
    startsAt: start,
    clubSlug: 'sc2-club',
    type: 'Competition',
    title: 'CTF War',
    clubName: 'SC²',
    location: 'SUP’COM',
  })
  const events = [
    event('past', '2026-12-16T12:00:00.000Z'),
    event('near', '2026-12-18T12:00:00.000Z'),
    event('later', '2026-12-26T12:00:00.000Z'),
  ]
  assert.deepEqual(
    filterEvents(events, { period: 'week' }, now).map((e) => e.slug),
    ['near'],
  )
  assert.deepEqual(
    filterEvents(events, { search: 'ctf', club: 'sc2-club' }, now).length,
    3,
  )
})
