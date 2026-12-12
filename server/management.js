import { clubPhotos } from '../shared/photos.js'
import { manageTeasers, officerPhotos } from './media.js'
import { requireVerified } from './verification.js'
import { Router } from 'express'
import { randomBytes } from 'node:crypto'
import { transaction } from './database.js'
import { clubCategories, eventTypes } from './seed.js'
import {
  HttpError,
  requiredText,
  tunisDate,
  validateEmail,
} from './validation.js'

function eventInput(body) {
  const title = requiredText(body.title, 'Title', 3, 100)
  const type = requiredText(body.type, 'Event type', 2, 40)
  if (!eventTypes.includes(type))
    throw new HttpError(400, 'Select a valid event type.')
  const startsAt = tunisDate(body.startsAt)
  const endsAt = tunisDate(body.endsAt)
  if (endsAt <= startsAt)
    throw new HttpError(400, 'End time must be after the start time.')
  const location = requiredText(body.location, 'Location', 2, 100)
  const capacity = Number(body.capacity)
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 5000)
    throw new HttpError(400, 'Capacity must be between 1 and 5,000.')
  const description = requiredText(body.description, 'Description', 10, 2000)
  return { title, type, startsAt, endsAt, location, capacity, description }
}

function coverSelection(req) {
  const requested = req.body.coverId
  if (requested === undefined) return req.event?.coverId ?? null
  if (requested === null || requested === '') return null
  if (!clubPhotos(req.club.theme).some((item) => item.id === requested)) {
    throw new HttpError(400, 'Choose a cover photo from this club’s gallery.')
  }
  return requested
}

export function managementRouter(db, catalog, auth) {
  const router = Router()
  router.use(auth.required, requireVerified)

  router.param('clubSlug', (req, _res, next, slug) => {
    const club = catalog.club(slug)
    if (!club) throw new HttpError(404, 'Club not found.')
    if (
      !db
        .prepare(
          'SELECT 1 FROM club_managers WHERE user_id = ? AND club_id = ?',
        )
        .get(req.user.id, club.id)
    ) {
      throw new HttpError(403, 'You do not manage this club.')
    }
    req.club = club
    next()
  })

  router.param('eventSlug', (req, _res, next, slug) => {
    const event = catalog.event(slug)
    if (!event || event.clubSlug !== req.club.slug)
      throw new HttpError(404, 'Event not found in this club.')
    req.event = event
    next()
  })

  router.get('/:clubSlug', (req, res) => {
    res.json({
      club: req.club,
      officers: catalog.officers(req.club.id),
      events: catalog.clubEvents(req.club.id),
      categories: clubCategories,
      eventTypes,
    })
  })

  router.patch('/:clubSlug', (req, res) => {
    const { name, category, tagline, description, email, objectives } = req.body
    if (!clubCategories.includes(category))
      throw new HttpError(400, 'Select a valid club category.')
    if (
      !Array.isArray(objectives) ||
      objectives.length < 1 ||
      objectives.length > 6
    ) {
      throw new HttpError(400, 'Enter one to six club objectives.')
    }
    db.prepare(
      'UPDATE clubs SET name = ?, category = ?, tagline = ?, description = ?, email = ?, objectives = ? WHERE id = ?',
    ).run(
      requiredText(name, 'Club name', 2, 80),
      category,
      requiredText(tagline, 'Tagline', 5, 120),
      requiredText(description, 'Description', 10, 2000),
      validateEmail(email),
      JSON.stringify(
        objectives.map((item) => requiredText(item, 'Objective', 2, 150)),
      ),
      req.club.id,
    )
    res.json(catalog.club(req.club.slug))
  })

  router.post('/:clubSlug/events', (req, res) => {
    const { title, type, startsAt, endsAt, location, capacity, description } =
      eventInput(req.body)
    if (startsAt <= new Date().toISOString())
      throw new HttpError(400, 'Choose a future start time.')
    const base =
      title
        .normalize('NFKD')
        .replace(/[^\w\s-]/g, '')
        .trim()
        .toLowerCase()
        .replace(/[\s_-]+/g, '-')
        .slice(0, 72) || 'event'
    const slug = `${base}-${randomBytes(6).toString('hex')}`
    db.prepare(
      `
      INSERT INTO events (slug, club_id, title, type, starts_at, ends_at, location, capacity, description, cover_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    ).run(
      slug,
      req.club.id,
      title,
      type,
      startsAt,
      endsAt,
      location,
      capacity,
      description,
      coverSelection(req),
    )
    res.status(201).json(catalog.event(slug))
  })

  router.patch('/:clubSlug/events/:eventSlug', (req, res) => {
    const { title, type, startsAt, endsAt, location, capacity, description } =
      eventInput(req.body)
    if (
      startsAt !== req.event.startsAt &&
      startsAt <= new Date().toISOString()
    ) {
      throw new HttpError(
        400,
        'Choose a future start time when rescheduling an event.',
      )
    }
    transaction(db, () => {
      const { count } = db
        .prepare(
          'SELECT COUNT(*) AS count FROM registrations WHERE event_id = ?',
        )
        .get(req.event.id)
      if (capacity < count)
        throw new HttpError(
          409,
          `There are already ${count} registrations for this event.`,
        )
      db.prepare(
        `
        UPDATE events SET title = ?, type = ?, starts_at = ?, ends_at = ?, location = ?, capacity = ?, description = ?, cover_id = ? WHERE id = ?
      `,
      ).run(
        title,
        type,
        startsAt,
        endsAt,
        location,
        capacity,
        description,
        coverSelection(req),
        req.event.id,
      )
    })
    res.json(catalog.event(req.event.slug))
  })

  router.delete('/:clubSlug/events/:eventSlug', (req, res) => {
    db.prepare('DELETE FROM events WHERE id = ?').run(req.event.id)
    res.status(204).end()
  })

  router.get('/:clubSlug/events/:eventSlug/participants', (req, res) => {
    const participants = db
      .prepare(
        `
      SELECT u.id, u.name, u.email, r.status FROM registrations r JOIN users u ON u.id = r.user_id
      WHERE r.event_id = ? ORDER BY u.name
    `,
      )
      .all(req.event.id)
    res.json({ event: req.event, participants })
  })

  router.patch(
    '/:clubSlug/events/:eventSlug/participants/:userId',
    (req, res) => {
      const { status } = req.body
      const userId = Number(req.params.userId)
      if (!Number.isSafeInteger(userId) || userId < 1)
        throw new HttpError(404, 'Participant not found.')
      if (!['registered', 'attended', 'absent'].includes(status))
        throw new HttpError(400, 'Select a valid attendance status.')
      const { changes } = db
        .prepare(
          'UPDATE registrations SET status = ? WHERE event_id = ? AND user_id = ?',
        )
        .run(status, req.event.id, userId)
      if (!changes) throw new HttpError(404, 'Participant not found.')
      res.json({ status })
    },
  )

  officerPhotos(router, db, catalog)
  manageTeasers(router, db)
  router.patch('/:clubSlug/officers/:id', (req, res) => {
    const name = requiredText(req.body.name, 'Name', 2, 80),
      role = requiredText(req.body.role, 'Role', 2, 60)
    const result = db
      .prepare(
        'UPDATE club_officers SET name=?,role=? WHERE id=? AND club_id=?',
      )
      .run(name, role, req.params.id, req.club.id)
    if (!result.changes)
      throw new HttpError(404, 'Officer not found in this club.')
    res.json({ officers: catalog.officers(req.club.id) })
  })
  return router
}
