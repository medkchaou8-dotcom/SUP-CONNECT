import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { extendCommunity, seedOfficers } from './community.js'
import { seed } from './seed.js'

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
    seedOfficers(db)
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
