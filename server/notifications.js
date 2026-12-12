import { Router } from 'express'
import { HttpError } from './validation.js'

export function notify(db, userId, kind, title, body, link) {
  db.prepare(
    'INSERT INTO notifications (user_id,kind,title,body,link,created_at) VALUES(?,?,?,?,?,?)',
  ).run(userId, kind, title, body, link, new Date().toISOString())
}
export function notificationsRouter(db, auth) {
  const router = Router()
  router.use(auth.required)
  router.get('/unread', (req, res) =>
    res.json({
      unread: db
        .prepare(
          'SELECT count(*) AS n FROM notifications WHERE user_id=? AND read_at IS NULL',
        )
        .get(req.user.id).n,
    }),
  )
  router.get('/', (req, res) => {
    const before =
      req.query.before === undefined
        ? Number.MAX_SAFE_INTEGER
        : Number(req.query.before)
    if (!Number.isSafeInteger(before) || before < 1)
      throw new HttpError(400, 'Invalid inbox page.')
    const rows = db
      .prepare(
        'SELECT id,kind,title,body,link,created_at AS createdAt,read_at AS readAt FROM notifications WHERE user_id=? AND id<? ORDER BY id DESC LIMIT 31',
      )
      .all(req.user.id, before)
    const unread = db
      .prepare(
        'SELECT count(*) AS n FROM notifications WHERE user_id=? AND read_at IS NULL',
      )
      .get(req.user.id).n
    res.json({ items: rows.slice(0, 30), more: rows.length > 30, unread })
  })
  router.post('/read-all', (req, res) => {
    db.prepare(
      'UPDATE notifications SET read_at=? WHERE user_id=? AND read_at IS NULL',
    ).run(new Date().toISOString(), req.user.id)
    res.status(204).end()
  })
  router.post('/:id/read', (req, res) => {
    const result = db
      .prepare(
        'UPDATE notifications SET read_at=COALESCE(read_at,?) WHERE user_id=? AND id=?',
      )
      .run(new Date().toISOString(), req.user.id, req.params.id)
    if (!result.changes) throw new HttpError(404, 'Notification not found.')
    res.status(204).end()
  })
  return router
}
