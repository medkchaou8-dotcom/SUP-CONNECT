import { Router } from 'express'
import { HttpError } from './validation.js'

const escapeText = (text) =>
  String(text)
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;')
const stamp = (value) =>
  new Date(value)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '')

// Calendar clients expect CRLF and physical lines of at most 75 octets.
function fold(line) {
  const chunks = []
  let part = '',
    bytes = 0
  for (const char of line) {
    const size = Buffer.byteLength(char)
    if (bytes + size > 75) {
      chunks.push(part)
      part = ' '
      bytes = 1
    }
    part += char
    bytes += size
  }
  chunks.push(part)
  return chunks.join('\r\n')
}

export function calendarFile(events) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SUPCONNECT//Student Calendar//EN',
    'CALSCALE:GREGORIAN',
  ]
  const now = stamp(Date.now())
  for (const event of events) {
    lines.push(
      'BEGIN:VEVENT',
      'UID:' + event.slug + '@supconnect.test',
      'DTSTAMP:' + now,
      'DTSTART:' + stamp(event.startsAt),
      'DTEND:' + stamp(event.endsAt),
      'SUMMARY:' + escapeText(event.title),
      'LOCATION:' + escapeText(event.location),
      'DESCRIPTION:' + escapeText(event.clubName + '\n' + event.description),
      'END:VEVENT',
    )
  }
  return [...lines, 'END:VCALENDAR', ''].map(fold).join('\r\n')
}

function download(res, name, events) {
  res
    .attachment(name + '.ics')
    .type('text/calendar; charset=utf-8')
    .send(calendarFile(events))
}

export function plannerRouter(db, data, auth) {
  const router = Router()
  function getEvent(slug) {
    const event = data.event(slug)
    if (!event) throw new HttpError(404, 'Event not found.')
    return event
  }
  router.get('/calendar/event/:slug', (req, res) => {
    const event = getEvent(req.params.slug)
    download(res, event.slug, [event])
  })
  router.get('/me/planner/calendar', auth.required, (req, res) => {
    const all = [
      ...data.savedEvents(req.user.id),
      ...data.registeredEvents(req.user.id),
    ]
    const unique = Array.from(
      new Map(all.map((event) => [event.id, event])).values(),
    )
    const upcoming = unique.filter(
      (event) => Date.parse(event.startsAt) > Date.now(),
    )
    download(
      res,
      'supconnect-planner',
      upcoming.sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
    )
  })
  router.post('/me/planner/:slug', auth.required, (req, res) => {
    const event = getEvent(req.params.slug)
    db.prepare(
      'INSERT OR IGNORE INTO saved_events (user_id, event_id) VALUES (?, ?)',
    ).run(req.user.id, event.id)
    res.status(204).end()
  })
  router.delete('/me/planner/:slug', auth.required, (req, res) => {
    const event = getEvent(req.params.slug)
    db.prepare(
      'DELETE FROM saved_events WHERE user_id = ? AND event_id = ?',
    ).run(req.user.id, event.id)
    res.status(204).end()
  })
  return router
}
