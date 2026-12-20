import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { extendCommunity, officers, seedOfficers } from './community.js'
import { hashPassword, migrateCatalog, seed } from './seed.js'

export function openDatabase(path, includeDemo = true) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true })
  const db = new DatabaseSync(path)
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS clubs (
      id INTEGER PRIMARY KEY, slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
      category TEXT NOT NULL, tagline TEXT NOT NULL, description TEXT NOT NULL,
      objectives TEXT NOT NULL, email TEXT NOT NULL, theme TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL, program TEXT NOT NULL DEFAULT '', bio TEXT NOT NULL DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY, slug TEXT NOT NULL UNIQUE, club_id INTEGER NOT NULL REFERENCES clubs(id),
      title TEXT NOT NULL, type TEXT NOT NULL, starts_at TEXT NOT NULL, ends_at TEXT NOT NULL,
      location TEXT NOT NULL, capacity INTEGER NOT NULL CHECK (capacity > 0), description TEXT NOT NULL, cover_id TEXT
    );
    CREATE TABLE IF NOT EXISTS memberships (
      user_id INTEGER NOT NULL REFERENCES users(id), club_id INTEGER NOT NULL REFERENCES clubs(id),
      PRIMARY KEY (user_id, club_id)
    );
    CREATE TABLE IF NOT EXISTS club_managers (
      user_id INTEGER NOT NULL REFERENCES users(id), club_id INTEGER NOT NULL REFERENCES clubs(id),
      PRIMARY KEY (user_id, club_id)
    );
    CREATE TABLE IF NOT EXISTS registrations (
      user_id INTEGER NOT NULL REFERENCES users(id), event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'registered' CHECK (status IN ('registered', 'attended', 'absent')),
      PRIMARY KEY (user_id, event_id)
    );
    CREATE TABLE IF NOT EXISTS saved_events (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      PRIMARY KEY (user_id, event_id)
    );
    CREATE INDEX IF NOT EXISTS idx_saved_by_event ON saved_events(event_id);
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), expires_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS contact_messages (
      id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL, message TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_events_club ON events(club_id, starts_at);
    CREATE INDEX IF NOT EXISTS idx_registrations_event ON registrations(event_id);
    CREATE INDEX IF NOT EXISTS idx_memberships_club ON memberships(club_id);
  `)
  transaction(db, () => {
    // Upgrade existing Objective 3/4 databases in place. A missing cover uses
    // the event's default photo until its manager makes an explicit selection.
    const columns = db.prepare('PRAGMA table_info(events)').all()
    if (!columns.some((column) => column.name === 'cover_id')) {
      db.exec('ALTER TABLE events ADD COLUMN cover_id TEXT')
    }
    extendCommunity(db)
    if (!db.prepare('SELECT 1 FROM clubs LIMIT 1').get()) seed(db, includeDemo)
    migrateCatalog(db)
    if (db.prepare('PRAGMA user_version').get().user_version < 11) {
      db.prepare(
        "INSERT OR IGNORE INTO clubs(slug,name,category,tagline,description,objectives,email,theme) VALUES('ieee-supcom','IEEE SUP’COM','Student Association','Connect, learn and grow with IEEE SUP’COM.','IEEE SUP’COM connects students through technical activities and professional development workshops.','[\"Share technical knowledge\",\"Develop communication skills\",\"Connect students and professionals\"]','ieee-supcom@example.test','ieee')",
      ).run()
      db.prepare(
        "UPDATE events SET club_id=(SELECT id FROM clubs WHERE slug='ieee-supcom') WHERE slug='prototype-open-lab'",
      ).run()
      db.exec('PRAGMA user_version = 11')
    }
    if (db.prepare('PRAGMA user_version').get().user_version < 12) {
      db.prepare(
        "UPDATE clubs SET category='Student Association',tagline='Connect, learn and grow with IEEE SUP’COM.',objectives='[\"Share technical knowledge\",\"Develop communication skills\",\"Connect students and professionals\"]' WHERE slug='ieee-supcom'",
      ).run()
      db.exec('PRAGMA user_version = 12')
    }
    seedOfficers(db)
    if (db.prepare('PRAGMA user_version').get().user_version < 13) {
      db.prepare(
        "UPDATE users SET name='Karim Mnasri' WHERE email='student@supconnect.test'",
      ).run()
      db.prepare(
        "UPDATE users SET name='Mohamed Kchaou',portrait='green-chair' WHERE email='manager@supconnect.test'",
      ).run()
      const manager = db
        .prepare("SELECT id FROM users WHERE email='manager@supconnect.test'")
        .get()
      const cyber = db
        .prepare("SELECT id FROM clubs WHERE slug='green-club'")
        .get()
      const robot = db
        .prepare("SELECT id FROM clubs WHERE slug='tech-club'")
        .get()
      if (manager && cyber) {
        db.prepare(
          'DELETE FROM club_managers WHERE user_id=? AND club_id<>?',
        ).run(manager.id, cyber.id)
        db.prepare(
          'INSERT OR IGNORE INTO club_managers(user_id,club_id) VALUES(?,?)',
        ).run(manager.id, cyber.id)
        if (robot)
          db.prepare(
            'DELETE FROM memberships WHERE user_id=? AND club_id=?',
          ).run(manager.id, robot.id)
        db.prepare(
          'INSERT OR IGNORE INTO memberships(user_id,club_id) VALUES(?,?)',
        ).run(manager.id, cyber.id)
      }
      const officerUpsert =
        db.prepare(`INSERT INTO club_officers(club_id,position,name,role,portrait)
        VALUES(?,?,?,?,?) ON CONFLICT(club_id,position) DO UPDATE SET name=excluded.name,role=excluded.role`)
      for (const club of db.prepare('SELECT id,theme FROM clubs').all()) {
        const names = officers[club.theme]
        if (!names) continue
        names.forEach((name, position) =>
          officerUpsert.run(
            club.id,
            position,
            name,
            position === 0
              ? 'Chair'
              : position === 1
                ? 'Vice Chair'
                : 'Secretary',
            club.theme +
              (position === 0
                ? '-chair'
                : position === 1
                  ? '-vice'
                  : '-secretary'),
          ),
        )
      }
      db.exec('PRAGMA user_version = 13')
    }

    if (db.prepare('PRAGMA user_version').get().user_version < 14) {
      db.prepare(
        "UPDATE club_officers SET name='Mohamed Kchaou' WHERE club_id=(SELECT id FROM clubs WHERE slug='green-club') AND position=1 AND name='Mohamed Amine Messai'",
      ).run()
      db.exec('PRAGMA user_version = 14')
    }
    if (db.prepare('PRAGMA user_version').get().user_version < 15) {
      const update = db.prepare(
        "UPDATE club_officers SET name=?,role=? WHERE club_id=(SELECT id FROM clubs WHERE slug='green-club') AND position=?",
      )
      update.run('Mohamed Kchaou', 'Chair', 0)
      update.run('Salem Essid', 'Vice Chair', 1)
      db.exec('PRAGMA user_version = 15')
    }
    if (db.prepare('PRAGMA user_version').get().user_version < 16) {
      db.prepare(
        `UPDATE events
         SET starts_at = strftime('%Y-%m-%dT%H:%M:%fZ', starts_at, '+14 days'),
             ends_at = strftime('%Y-%m-%dT%H:%M:%fZ', ends_at, '+14 days')
         WHERE slug IN ('supcom-forum', 'inter-school-tournament',
                        'campus-photo-walk', 'campus-planting-day', 'idea-jam')`,
      ).run()
      db.exec('PRAGMA user_version = 16')
    }
    if (db.prepare('PRAGMA user_version').get().user_version < 17) {
      db.prepare(
        "UPDATE events SET starts_at='2026-12-31T15:00:00.000Z', ends_at='2026-12-31T17:00:00.000Z' WHERE slug='supcom-forum'",
      ).run()
      db.exec('PRAGMA user_version = 17')
    }
    if (db.prepare('PRAGMA user_version').get().user_version < 18) {
      const existingDemoManager = db
        .prepare("SELECT id FROM users WHERE email='manager@supconnect.test'")
        .get()
      if (existingDemoManager) {
        const managerAccounts = [
          [
            'Mohamed Yassine Mansour',
            'mohamed.yassine.mansour@supconnect.test',
            'tech-chair',
            'tech-club',
          ],
          [
            'Mohamed Amine Trabelsi',
            'mohamed.amine.trabelsi@supconnect.test',
            'media-chair',
            'media-club',
          ],
          [
            'Karim Mansour',
            'karim.mansour@supconnect.test',
            'sport-chair',
            'sport-club',
          ],
          [
            'Ameni Kharrat',
            'ameni.kharrat@supconnect.test',
            'innovation-chair',
            'innovation-club',
          ],
          [
            'Mohamed Jeljli',
            'mohamed.jeljli@supconnect.test',
            'ieee-chair',
            'ieee-supcom',
          ],
        ]
        for (const [name, email, portrait] of managerAccounts) {
          db.prepare(
            'INSERT OR IGNORE INTO users(name,email,password_hash,email_verified_at,portrait,program) VALUES(?,?,?,?,?,?)',
          ).run(
            name,
            email,
            hashPassword('CampusDemo2026!'),
            new Date().toISOString(),
            portrait,
            'Engineering',
          )
        }
        const assign = db.prepare(
          `INSERT OR IGNORE INTO club_managers(user_id,club_id)
           SELECT u.id,c.id FROM users u,clubs c WHERE u.email=? AND c.slug=?`,
        )
        for (const [, email, , slug] of managerAccounts) assign.run(email, slug)
        assign.run('manager@supconnect.test', 'sc2-club')
      }
      db.exec('PRAGMA user_version = 18')
    }
    if (db.prepare('PRAGMA user_version').get().user_version < 19) {
      db.prepare(
        "UPDATE clubs SET slug='sc2-club',email='sc2@example.test',theme='cybersecurity' WHERE slug='green-club'",
      ).run()
      db.prepare(
        "UPDATE users SET portrait='sc2-chair' WHERE email='manager@supconnect.test'",
      ).run()
      db.prepare(
        "UPDATE club_officers SET portrait=replace(portrait,'green-','sc2-') WHERE club_id=(SELECT id FROM clubs WHERE slug='sc2-club')",
      ).run()
      db.exec('PRAGMA user_version = 19')
    }
    if (db.prepare('PRAGMA user_version').get().user_version < 20) {
      const setEventTime = db.prepare(
        'UPDATE events SET starts_at=?, ends_at=? WHERE slug=?',
      )
      for (const [slug, start, end] of [
        [
          'inter-school-tournament',
          '2027-01-04T08:00:00.000Z',
          '2027-01-04T16:00:00.000Z',
        ],
        [
          'campus-photo-walk',
          '2027-01-07T15:00:00.000Z',
          '2027-01-07T17:00:00.000Z',
        ],
        [
          'campus-planting-day',
          '2027-01-08T09:00:00.000Z',
          '2027-01-08T11:00:00.000Z',
        ],
        ['idea-jam', '2027-01-17T16:00:00.000Z', '2027-01-17T18:00:00.000Z'],
      ])
        setEventTime.run(start, end, slug)
      db.prepare(
        "UPDATE notifications SET link=replace(link,'/clubs/green-club','/clubs/sc2-club') WHERE link LIKE '/clubs/green-club%'",
      ).run()
      db.exec('PRAGMA user_version = 20')
    }
    if (db.prepare('PRAGMA user_version').get().user_version < 21) {
      db.prepare(
        "UPDATE events SET slug='ctf-war' WHERE slug='campus-planting-day' AND NOT EXISTS (SELECT 1 FROM events WHERE slug='ctf-war')",
      ).run()
      db.prepare(
        "UPDATE notifications SET link=replace(link,'/events/campus-planting-day','/events/ctf-war') WHERE link LIKE '/events/campus-planting-day%'",
      ).run()
      db.exec('PRAGMA user_version = 21')
    }
  })
  return db
}

export function transaction(db, action) {
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = action()
    db.exec('COMMIT')
    return result
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}
