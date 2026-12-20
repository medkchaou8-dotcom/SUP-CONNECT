export const officers = {
  tech: ['Mohamed Yassine Mansour', 'Mahdi Maati', 'Ahmed El Behi'],
  media: ['Mohamed Amine Trabelsi', 'Rami Mabrouk', 'Mohamed Batti'],
  sport: ['Karim Mansour', 'Fedi Jelassi'],
  cybersecurity: ['Mohamed Kchaou', 'Salem Essid'],
  innovation: ['Ameni Kharrat', 'Yassmine Sellami'],
  ieee: ['Mohamed Jeljli', 'Mohamed Amine Messai'],
}

export function extendCommunity(db) {
  const fields = db.prepare('PRAGMA table_info(users)').all()
  if (!fields.some((f) => f.name === 'email_verified_at')) {
    db.exec(
      'ALTER TABLE users ADD COLUMN email_verified_at TEXT; ALTER TABLE users ADD COLUMN portrait TEXT',
    )
    const demoManager = db
      .prepare(
        "SELECT 1 FROM users u JOIN club_managers m ON m.user_id=u.id WHERE u.email='manager@supconnect.test'",
      )
      .get()
    if (demoManager)
      db.exec(
        "UPDATE users SET email_verified_at=CURRENT_TIMESTAMP, portrait=CASE email WHEN 'manager@supconnect.test' THEN 'tech-chair' ELSE 'student' END WHERE email IN ('manager@supconnect.test','student@supconnect.test')",
      )
  }
  db.exec(`
    CREATE TABLE IF NOT EXISTS club_officers (
      id INTEGER PRIMARY KEY, club_id INTEGER NOT NULL REFERENCES clubs(id),
      position INTEGER NOT NULL, name TEXT NOT NULL, role TEXT NOT NULL, portrait TEXT NOT NULL,
      UNIQUE(club_id, position)
    );
    CREATE TABLE IF NOT EXISTS officer_photos (
      officer_id INTEGER PRIMARY KEY REFERENCES club_officers(id) ON DELETE CASCADE,
      version TEXT NOT NULL, mime TEXT NOT NULL, content BLOB NOT NULL
    );
    CREATE TABLE IF NOT EXISTS profile_photos (
      user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      version TEXT NOT NULL, mime TEXT NOT NULL, content BLOB NOT NULL
    );
    CREATE TABLE IF NOT EXISTS event_teasers (
      event_id INTEGER PRIMARY KEY REFERENCES events(id) ON DELETE CASCADE,
      version TEXT NOT NULL, content BLOB NOT NULL
    );
    CREATE TABLE IF NOT EXISTS email_verifications (
      token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      issued_at INTEGER NOT NULL, expires_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_verifications_user ON email_verifications(user_id, issued_at);
    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      kind TEXT NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL, link TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')), read_at TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_inbox ON notifications(user_id,id DESC);
  `)
  // Commit audience-specific notifications in the transaction that changes the underlying record.
  db.exec(`
    CREATE TRIGGER IF NOT EXISTS nt_join AFTER INSERT ON memberships BEGIN
      INSERT INTO notifications(user_id,kind,title,body,link)
      SELECT NEW.user_id, 'club', 'Membership confirmed', 'You joined '||name||'.', '/clubs/'||slug
      FROM clubs WHERE id=NEW.club_id;
    END;
    CREATE TRIGGER IF NOT EXISTS nt_booked AFTER INSERT ON registrations BEGIN
      INSERT INTO notifications(user_id,kind,title,body,link)
      SELECT NEW.user_id, 'event', 'Your place is reserved', title||' has been added to your registrations.', '/events/'||slug
      FROM events WHERE id=NEW.event_id;
    END;
    CREATE TRIGGER IF NOT EXISTS nt_unbooked AFTER DELETE ON registrations BEGIN
      INSERT INTO notifications(user_id,kind,title,body,link)
      SELECT OLD.user_id, 'event', 'Registration canceled', 'Your place at '||title||' was released.', '/events/'||slug
      FROM events WHERE id=OLD.event_id;
    END;
    CREATE TRIGGER IF NOT EXISTS nt_created AFTER INSERT ON events BEGIN
      INSERT INTO notifications(user_id,kind,title,body,link)
      SELECT user_id, 'club', 'New club event', NEW.title||' was added to the calendar.', '/events/'||NEW.slug
      FROM memberships WHERE club_id=NEW.club_id;
    END;
    CREATE TRIGGER IF NOT EXISTS nt_event_change AFTER UPDATE ON events
    WHEN NEW.title IS NOT OLD.title OR NEW.starts_at IS NOT OLD.starts_at OR NEW.ends_at IS NOT OLD.ends_at
      OR NEW.location IS NOT OLD.location OR NEW.description IS NOT OLD.description OR NEW.capacity IS NOT OLD.capacity
      OR NEW.type IS NOT OLD.type
    BEGIN
      INSERT INTO notifications(user_id,kind,title,body,link)
      SELECT user_id, 'event', 'Event details updated', 'Check the latest details for '||NEW.title||'.', '/events/'||NEW.slug
      FROM (SELECT user_id FROM registrations WHERE event_id=NEW.id UNION SELECT user_id FROM saved_events WHERE event_id=NEW.id);
    END;
    CREATE TRIGGER IF NOT EXISTS nt_event_removed BEFORE DELETE ON events BEGIN
      INSERT INTO notifications(user_id,kind,title,body,link)
      SELECT user_id, 'event', 'Event canceled', OLD.title||' was removed from the calendar.', '/events'
      FROM (SELECT user_id FROM registrations WHERE event_id=OLD.id UNION SELECT user_id FROM saved_events WHERE event_id=OLD.id);
      UPDATE notifications SET link='/events' WHERE link='/events/'||OLD.slug;
    END;
    CREATE TRIGGER IF NOT EXISTS nt_attendance AFTER UPDATE OF status ON registrations WHEN NEW.status IS NOT OLD.status BEGIN
      INSERT INTO notifications(user_id,kind,title,body,link)
      SELECT NEW.user_id, 'attendance', 'Attendance updated', title||' · '||NEW.status, '/dashboard/registrations'
      FROM events WHERE id=NEW.event_id;
    END;
  `)
}

export function seedOfficers(db) {
  const add = db.prepare(
    'INSERT OR IGNORE INTO club_officers(club_id,position,name,role,portrait) VALUES(?,?,?,?,?)',
  )
  for (const club of db.prepare('SELECT id,theme FROM clubs').all()) {
    const names = officers[club.theme]
    if (!names) continue
    names.forEach((name, i) =>
      add.run(
        club.id,
        i,
        name,
        i === 0 ? 'Chair' : i === 1 ? 'Vice Chair' : 'Secretary',
        club.theme + (i === 0 ? '-chair' : '-vice'),
      ),
    )
  }
}
