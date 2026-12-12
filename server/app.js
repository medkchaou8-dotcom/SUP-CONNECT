import express from 'express'
import compression from 'compression'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { authentication } from './auth.js'
import { catalog } from './catalog.js'
import { transaction } from './database.js'
import { createMailer } from './mail.js'
import { emailVerification, requireVerified } from './verification.js'
import { notificationsRouter } from './notifications.js'
import { profilePhotos, streamTeaser } from './media.js'
import { plannerRouter } from './planner.js'
import { managementRouter } from './management.js'
import { clubCategories, eventTypes } from './seed.js'
import {
  HttpError,
  optionalText,
  requiredText,
  validateEmail,
} from './validation.js'

const defaultClientPath = fileURLToPath(
  new URL('../client/dist/', import.meta.url),
)

export function createApp(
  db,
  {
    clientPath = defaultClientPath,
    publicPath = fileURLToPath(new URL('../client/public/', import.meta.url)),
    secureCookies = false,
    demoAccounts = true,
    mailer = createMailer(),
    publicOrigin = process.env.PUBLIC_BASE_URL ||
      process.env.SUPCONNECT_DEV_ORIGIN ||
      'http://127.0.0.1:' + (process.env.PORT || 3001),
  } = {},
) {
  const app = express()
  const api = express.Router()
  const data = catalog(db)
  const hasDemoAccounts = Boolean(
    db
      .prepare('SELECT 1 FROM users WHERE email = ?')
      .get('manager@supconnect.test'),
  )
  const verification = emailVerification(db, mailer, publicOrigin)
  const auth = authentication(db, {
    verification,
    mailMode: mailer.mode,
    secureCookies,
    demoAccounts: demoAccounts && hasDemoAccounts,
  })
  app.disable('x-powered-by')
  app.use(compression())
  api.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })
  api.use(express.json({ limit: '24kb' }))
  api.use((req, _res, next) => {
    if (
      ['POST', 'PATCH'].includes(req.method) &&
      (!req.is('application/json') || !req.body || Array.isArray(req.body))
    ) {
      throw new HttpError(415, 'Send a JSON object.')
    }
    next()
  })

  api.get('/health', (_req, res) => res.json({ status: 'ok' }))
  api.get('/clubs', (_req, res) =>
    res.json({ clubs: data.clubs(), categories: clubCategories }),
  )
  api.get('/clubs/:slug', (req, res) => {
    const club = data.club(req.params.slug)
    if (!club) throw new HttpError(404, 'Club not found.')
    res.json({
      club,
      officers: data.officers(club.id),
      events: data
        .clubEvents(club.id)
        .filter((event) => event.startsAt > new Date().toISOString()),
    })
  })
  api.get('/events', (_req, res) =>
    res.json({ events: data.events(), types: eventTypes, clubs: data.clubs() }),
  )
  api.get('/events/:slug', (req, res) => {
    const event = data.event(req.params.slug)
    if (!event) throw new HttpError(404, 'Event not found.')
    res.json(event)
  })

  api.get('/auth/session', auth.current)
  api.post('/auth/register', auth.register)
  api.post('/auth/login', auth.login)
  api.post('/auth/logout', auth.logout)

  api.post('/auth/verification/resend', auth.required, async (req, res) => {
    const delivery = await verification.issue(req.user)
    if (delivery === 'failed')
      throw new HttpError(
        503,
        'Email delivery failed. Please retry or contact the portal team.',
      )
    res.json({ delivery })
  })
  api.post('/auth/verification/confirm', (req, res) => {
    verification.confirm(req.body.token)
    res.json({ verified: true })
  })
  api.use('/me/notifications', notificationsRouter(db, auth))
  profilePhotos(api, db, auth)
  api.get('/media/events/:slug/teaser', (req, res) =>
    streamTeaser(db, req, res),
  )

  api.get('/me/dashboard', auth.required, (req, res) => {
    const { id } = req.user
    res.json({
      user: req.user,
      clubs: data.memberClubs(id),
      registrations: data.registeredEvents(id),
      managedClubs: data.managedClubs(id),
      savedEvents: data.savedEvents(id),
    })
  })
  api.patch('/me/profile', auth.required, (req, res) => {
    const name = requiredText(req.body.name, 'Name', 2, 80)
    const program = optionalText(req.body.program, 'Program', 80)
    const bio = optionalText(req.body.bio, 'Bio', 400)
    db.prepare(
      'UPDATE users SET name = ?, program = ?, bio = ? WHERE id = ?',
    ).run(name, program, bio, req.user.id)
    res.json({ user: auth.getUser(req.user.id) })
  })

  api.post(
    '/clubs/:slug/membership',
    auth.required,
    requireVerified,
    (req, res) => {
      const club = data.club(req.params.slug)
      if (!club) throw new HttpError(404, 'Club not found.')
      db.prepare(
        'INSERT OR IGNORE INTO memberships (user_id, club_id) VALUES (?, ?)',
      ).run(req.user.id, club.id)
      res.json({ club: data.club(club.slug) })
    },
  )
  api.delete('/clubs/:slug/membership', auth.required, (req, res) => {
    const club = data.club(req.params.slug)
    if (!club) throw new HttpError(404, 'Club not found.')
    db.prepare('DELETE FROM memberships WHERE user_id = ? AND club_id = ?').run(
      req.user.id,
      club.id,
    )
    res.json({ club: data.club(club.slug) })
  })

  api.post(
    '/events/:slug/registration',
    auth.required,
    requireVerified,
    (req, res) => {
      const event = transaction(db, () => {
        const selected = data.event(req.params.slug)
        if (!selected) throw new HttpError(404, 'Event not found.')
        if (
          db
            .prepare(
              'SELECT 1 FROM registrations WHERE user_id = ? AND event_id = ?',
            )
            .get(req.user.id, selected.id)
        )
          return selected
        if (selected.startsAt <= new Date().toISOString())
          throw new HttpError(409, 'Registration has closed.')
        if (selected.available < 1)
          throw new HttpError(409, 'This event is full.')
        db.prepare(
          'INSERT INTO registrations (user_id, event_id) VALUES (?, ?)',
        ).run(req.user.id, selected.id)
        return data.event(req.params.slug)
      })
      res.json({ event })
    },
  )
  api.delete('/events/:slug/registration', auth.required, (req, res) => {
    const event = transaction(db, () => {
      const selected = data.event(req.params.slug)
      if (!selected) throw new HttpError(404, 'Event not found.')
      if (selected.startsAt <= new Date().toISOString())
        throw new HttpError(409, 'This event has already started.')
      db.prepare(
        'DELETE FROM registrations WHERE user_id = ? AND event_id = ?',
      ).run(req.user.id, selected.id)
      return data.event(req.params.slug)
    })
    res.json({ event })
  })

  api.post('/contact', (req, res) => {
    const name = requiredText(req.body.name, 'Name', 2, 80)
    const email = validateEmail(req.body.email)
    const message = requiredText(req.body.message, 'Message', 10, 2000)
    db.prepare(
      'INSERT INTO contact_messages (name, email, message) VALUES (?, ?, ?)',
    ).run(name, email, message)
    res.status(201).json({ message: 'Your message has been saved.' })
  })

  api.use(plannerRouter(db, data, auth))
  api.use('/manage', managementRouter(db, data, auth))
  api.use((_req, _res, next) =>
    next(new HttpError(404, 'API endpoint not found.')),
  )
  app.use('/api', api)

  const index = join(clientPath, 'index.html')
  if (existsSync(index)) {
    app.use(
      express.static(clientPath, {
        index: false,
        setHeaders(res, path) {
          // Vite hashes bundle filenames, so cached files remain valid across releases.
          if (/[/\\]assets[/\\]/.test(path))
            res.set('Cache-Control', 'public, max-age=31536000, immutable')
          else res.set('Cache-Control', 'public, max-age=3600')
        },
      }),
    )
    // Media is shared by development and the portable production build.
    app.use(express.static(publicPath, { index: false, maxAge: '1h' }))
    app.get('/{*path}', (req, res, next) => {
      if (!req.accepts('html') || /\.[^/]+$/.test(req.path)) return next()
      res.set('Cache-Control', 'no-cache')
      res.sendFile('index.html', { root: clientPath })
    })
  }
  app.use((_req, _res, next) => next(new HttpError(404, 'Page not found.')))
  app.use((error, _req, res, next) => {
    if (res.headersSent) return next(error)
    if (error.type === 'entity.parse.failed')
      return res.status(400).json({ message: 'Send valid JSON.' })
    if (
      error instanceof HttpError ||
      (error.status >= 400 && error.status < 500)
    )
      return res.status(error.status).json({ message: error.message })
    console.error(error)
    res.status(500).json({ message: 'Something went wrong. Please try again.' })
  })
  return app
}
