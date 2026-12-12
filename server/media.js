import express from 'express'
import { randomUUID } from 'node:crypto'
import { HttpError } from './validation.js'

function imageMime(bytes) {
  if (
    bytes.length >= 12 &&
    bytes[0] === 255 &&
    bytes[1] === 216 &&
    bytes[2] === 255
  )
    return 'image/jpeg'
  if (
    bytes.length >= 20 &&
    bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  )
    return 'image/png'
  if (
    bytes.length >= 16 &&
    bytes.toString('ascii', 0, 4) === 'RIFF' &&
    bytes.toString('ascii', 8, 12) === 'WEBP'
  )
    return 'image/webp'
  return null
}
const receiveImage = express.raw({
  type: ['image/jpeg', 'image/png', 'image/webp'],
  limit: '2mb',
})
function checkedImage(req) {
  const file = req.body,
    mime = Buffer.isBuffer(file) && imageMime(file)
  if (!mime || mime !== req.get('content-type')?.split(';')[0])
    throw new HttpError(415, 'Choose a JPEG, PNG or WebP photograph.')
  return { file, mime }
}
export function officerPhotos(router, db, catalog) {
  const path = '/:clubSlug/officers/:officerId/photo'
  router.param('officerId', (req, _res, next, id) => {
    if (
      !db
        .prepare('SELECT 1 FROM club_officers WHERE id=? AND club_id=?')
        .get(id, req.club.id)
    )
      throw new HttpError(404, 'Officer not found in this club.')
    next()
  })
  router.put(path, receiveImage, (req, res) => {
    const { file, mime } = checkedImage(req)
    db.prepare(
      'INSERT INTO officer_photos(officer_id,version,mime,content) VALUES(?,?,?,?) ON CONFLICT(officer_id) DO UPDATE SET version=excluded.version,mime=excluded.mime,content=excluded.content',
    ).run(req.params.officerId, randomUUID(), mime, file)
    res.json({ officers: catalog.officers(req.club.id) })
  })
  router.delete(path, (req, res) => {
    db.prepare('DELETE FROM officer_photos WHERE officer_id=?').run(
      req.params.officerId,
    )
    res.json({ officers: catalog.officers(req.club.id) })
  })
}
export function profilePhotos(api, db, auth) {
  api.get('/media/officers/:id/photo', (req, res) => {
    const photo = db
      .prepare('SELECT mime,content FROM officer_photos WHERE officer_id=?')
      .get(req.params.id)
    if (!photo) throw new HttpError(404, 'Officer photo not found.')
    res
      .set('X-Content-Type-Options', 'nosniff')
      .type(photo.mime)
      .send(Buffer.from(photo.content))
  })
  api.get('/me/photo', auth.required, (req, res) => {
    const row = db
      .prepare('SELECT mime,content FROM profile_photos WHERE user_id=?')
      .get(req.user.id)
    if (!row) throw new HttpError(404, 'Profile photo not found.')
    res
      .set('X-Content-Type-Options', 'nosniff')
      .type(row.mime)
      .send(Buffer.from(row.content))
  })
  api.put('/me/photo', auth.required, receiveImage, (req, res) => {
    const { file, mime } = checkedImage(req)
    db.prepare(
      'INSERT INTO profile_photos(user_id,version,mime,content) VALUES (?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET version=excluded.version,mime=excluded.mime,content=excluded.content',
    ).run(req.user.id, randomUUID(), mime, file)
    res.json({ user: auth.getUser(req.user.id) })
  })
  api.delete('/me/photo', auth.required, (req, res) => {
    db.prepare('DELETE FROM profile_photos WHERE user_id=?').run(req.user.id)
    res.json({ user: auth.getUser(req.user.id) })
  })
}

export function manageTeasers(router, db) {
  router.put(
    '/:clubSlug/events/:eventSlug/teaser',
    express.raw({ type: 'video/mp4', limit: '20mb' }),
    (req, res) => {
      const bytes = req.body
      if (
        !Buffer.isBuffer(bytes) ||
        bytes.length < 16 ||
        bytes.toString('ascii', 4, 8) !== 'ftyp'
      )
        throw new HttpError(415, 'Choose an MP4 video.')
      db.prepare(
        'INSERT INTO event_teasers(event_id,version,content) VALUES(?,?,?) ON CONFLICT(event_id) DO UPDATE SET version=excluded.version,content=excluded.content',
      ).run(req.event.id, randomUUID(), bytes)
      res.status(204).end()
    },
  )
  router.delete('/:clubSlug/events/:eventSlug/teaser', (req, res) => {
    db.prepare('DELETE FROM event_teasers WHERE event_id=?').run(req.event.id)
    res.status(204).end()
  })
}

export function streamTeaser(db, req, res) {
  const row = db
    .prepare(
      'SELECT t.event_id AS id,length(t.content) AS size FROM event_teasers t JOIN events e ON e.id=t.event_id WHERE e.slug=?',
    )
    .get(req.params.slug)
  if (!row) throw new HttpError(404, 'Event teaser not found.')
  const range = req.range(row.size)
  if (
    range === -1 ||
    range === -2 ||
    (range && (range.type !== 'bytes' || range.length !== 1))
  ) {
    res
      .set('Content-Range', 'bytes */' + row.size)
      .status(416)
      .end()
    return
  }
  const start = range ? range[0].start : 0,
    end = range ? range[0].end : row.size - 1
  res
    .set({
      'Accept-Ranges': 'bytes',
      'Content-Length': String(end - start + 1),
      'X-Content-Type-Options': 'nosniff',
    })
    .type('video/mp4')
  if (range)
    res
      .status(206)
      .set('Content-Range', 'bytes ' + start + '-' + end + '/' + row.size)
  if (req.method === 'HEAD') {
    res.end()
    return
  }
  const part = db
    .prepare(
      'SELECT substr(content,?,?) AS bytes FROM event_teasers WHERE event_id=?',
    )
    .get(start + 1, end - start + 1, row.id)
  res.end(Buffer.from(part.bytes))
}
