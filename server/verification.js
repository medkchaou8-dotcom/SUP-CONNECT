import { createHash, randomBytes } from 'node:crypto'
import { transaction } from './database.js'
import { HttpError } from './validation.js'
import { notify } from './notifications.js'

const digest = (value) => createHash('sha256').update(value).digest('hex')
const lifetime = 30 * 60 * 1000
export function emailVerification(db, mail, publicOrigin) {
  const base = new URL(publicOrigin)
  if (
    !['http:', 'https:'].includes(base.protocol) ||
    base.username ||
    base.password
  )
    throw new Error('PUBLIC_BASE_URL must be an HTTP or HTTPS origin.')
  return {
    async issue(user) {
      if (user.emailVerified) return 'verified'
      const token = randomBytes(32).toString('hex'),
        hash = digest(token),
        now = Date.now()
      transaction(db, () => {
        db.prepare('DELETE FROM email_verifications WHERE expires_at<=?').run(
          now,
        )
        const recent = db
          .prepare(
            'SELECT 1 FROM email_verifications WHERE user_id=? AND issued_at>?',
          )
          .get(user.id, now - 60000)
        if (recent)
          throw new HttpError(
            429,
            'A link was just requested. Try again in one minute.',
          )
        db.prepare(
          'INSERT INTO email_verifications (token_hash,user_id,issued_at,expires_at) VALUES (?,?,?,?)',
        ).run(hash, user.id, now, now + lifetime)
      })
      try {
        await mail.sendVerification(
          user.email,
          base.origin + '/verify-email#token=' + token,
        )
        return mail.mode
      } catch {
        db.prepare('DELETE FROM email_verifications WHERE token_hash=?').run(
          hash,
        )
        return 'failed'
      }
    },
    confirm(token) {
      if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token))
        throw new HttpError(400, 'This verification link is invalid.')
      transaction(db, () => {
        const record = db
          .prepare(
            'SELECT user_id FROM email_verifications WHERE token_hash=? AND expires_at>?',
          )
          .get(digest(token), Date.now())
        if (!record)
          throw new HttpError(
            410,
            'This link has expired or was already used. Sign in to request another if needed.',
          )
        db.prepare('UPDATE users SET email_verified_at=? WHERE id=?').run(
          new Date().toISOString(),
          record.user_id,
        )
        db.prepare('DELETE FROM email_verifications WHERE user_id=?').run(
          record.user_id,
        )
        notify(
          db,
          record.user_id,
          'account',
          'Email verified',
          'Your email is confirmed. You can join clubs and register for events.',
          '/dashboard/profile',
        )
      })
    },
  }
}
export function requireVerified(req, _res, next) {
  if (!req.user.emailVerified)
    throw new HttpError(
      403,
      'Verify your email before joining a club or registering for an event.',
    )
  next()
}
