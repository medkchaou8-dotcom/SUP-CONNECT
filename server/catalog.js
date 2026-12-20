import { teaserFor } from '../shared/teasers.js'
const clubSelect = `SELECT c.*,
  (SELECT COUNT(*) FROM memberships m WHERE m.club_id = c.id) AS members
  FROM clubs c`

const eventSelect = `SELECT e.*, c.slug AS club_slug, c.name AS club_name, c.theme,
  (SELECT version FROM event_teasers WHERE event_id=e.id) AS teaser_version,
  (SELECT COUNT(*) FROM registrations r WHERE r.event_id = e.id) AS registration_count
  FROM events e JOIN clubs c ON c.id = e.club_id`

const serializeClub = (row) =>
  row && {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.category,
    tagline: row.tagline,
    description: row.description,
    objectives: JSON.parse(row.objectives),
    email: row.email,
    theme: row.theme,
    members: row.members,
  }

const serializeEvent = (row) =>
  row && {
    id: row.id,
    slug: row.slug,
    title: row.title,
    teaser: teaserFor(row.slug, row.teaser_version),
    coverId: row.cover_id ?? null,
    type: row.type,
    clubSlug: row.club_slug,
    clubName: row.club_name,
    theme: row.theme,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    location: row.location,
    capacity: row.capacity,
    available: row.capacity - row.registration_count,
    description: row.description,
    registrationStatus: row.registration_status,
  }

function eventsInDisplayOrder(events) {
  const now = new Date().toISOString()
  return events.sort((a, b) => {
    const aUpcoming = a.endsAt > now
    const bUpcoming = b.endsAt > now
    if (aUpcoming !== bUpcoming) return aUpcoming ? -1 : 1
    return aUpcoming
      ? a.startsAt.localeCompare(b.startsAt)
      : b.startsAt.localeCompare(a.startsAt)
  })
}

export function catalog(db) {
  return {
    clubs: () =>
      db.prepare(`${clubSelect} ORDER BY c.id`).all().map(serializeClub),
    officers: (clubId) =>
      db
        .prepare(
          'SELECT id,name,role,portrait,(SELECT version FROM officer_photos WHERE officer_id=club_officers.id) AS photoVersion FROM club_officers WHERE club_id=? ORDER BY position',
        )
        .all(clubId),
    club: (slug) =>
      serializeClub(db.prepare(`${clubSelect} WHERE c.slug = ?`).get(slug)),
    memberClubs: (userId) =>
      db
        .prepare(
          `${clubSelect}
      JOIN memberships membership ON membership.club_id = c.id WHERE membership.user_id = ? ORDER BY c.name`,
        )
        .all(userId)
        .map(serializeClub),
    managedClubs: (userId) =>
      db
        .prepare(
          `${clubSelect}
      JOIN club_managers manager ON manager.club_id = c.id WHERE manager.user_id = ? ORDER BY c.name`,
        )
        .all(userId)
        .map(serializeClub),
    events: () =>
      eventsInDisplayOrder(db.prepare(eventSelect).all().map(serializeEvent)),
    clubEvents: (clubId) =>
      eventsInDisplayOrder(
        db
          .prepare(`${eventSelect} WHERE c.id = ?`)
          .all(clubId)
          .map(serializeEvent),
      ),
    event: (slug) =>
      serializeEvent(db.prepare(`${eventSelect} WHERE e.slug = ?`).get(slug)),
    savedEvents: (userId) =>
      db
        .prepare(
          `${eventSelect}
        JOIN saved_events saved ON saved.event_id = e.id
        WHERE saved.user_id = ? ORDER BY e.starts_at`,
        )
        .all(userId)
        .map(serializeEvent),
    registeredEvents: (userId) =>
      db
        .prepare(
          `SELECT listed.*, registration.status AS registration_status
      FROM (${eventSelect}) listed JOIN registrations registration ON registration.event_id = listed.id
      WHERE registration.user_id = ? ORDER BY listed.starts_at`,
        )
        .all(userId)
        .map(serializeEvent),
  }
}
