import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { hashPassword } from './seed.js'
import {
  HttpError,
  requiredText,
  validateEmail,
  validatePassword,
} from './validation.js'

const cookieName = 'supconnect_session'
const sessionDuration = 1000 * 60 * 60 * 24 * 7
const tokenHash = (token) => createHash('sha256').update(token).digest('hex')
const dummyHash = hashPassword('unused-local-password')

function readToken(req) {
  const cookie = req.headers.cookie
    ?.split(';')
    .map((entry) => entry.trim())
    .find((entry) => entry.startsWith(`${cookieName}=`))
  const token = cookie?.slice(cookieName.length + 1)
  return /^[a-f0-9]{64}$/.test(token ?? '') ? token : null
}

const userSelect =
  'SELECT id,name,email,program,bio,portrait,email_verified_at AS emailVerified,(SELECT version FROM profile_photos WHERE user_id=users.id) AS photoVersion FROM users'

export function authentication(
  db,
  { secureCookies, demoAccounts, verification, mailMode },
) {
  const cookieOptions = {
    httpOnly: true,
    sameSite: 'lax',
    secure: secureCookies,
    path: '/',
  }
  const getUser = (id) => db.prepare(`${userSelect} WHERE id = ?`).get(id)

  function clearSession(req) {
    const token = readToken(req)
    if (token)
      db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(
        tokenHash(token),
      )
  }

  function startSession(req, res, userId) {
    clearSession(req)
    const token = randomBytes(32).toString('hex')
    const now = Date.now()
    db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(now)
    db.prepare(
      'INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)',
    ).run(tokenHash(token), userId, now + sessionDuration)
    res.cookie(cookieName, token, { ...cookieOptions, maxAge: sessionDuration })
  }

  return {
    getUser,
    current(req, res) {
      const token = readToken(req)
      const session =
        token &&
        db
          .prepare(
            'SELECT user_id FROM sessions WHERE token_hash = ? AND expires_at > ?',
          )
          .get(tokenHash(token), Date.now())
      res.json({
        user: session ? getUser(session.user_id) : null,
        demoAccounts,
        mailMode,
      })
    },
    required(req, _res, next) {
      const token = readToken(req)
      const session =
        token &&
        db
          .prepare(
            'SELECT user_id FROM sessions WHERE token_hash = ? AND expires_at > ?',
          )
          .get(tokenHash(token), Date.now())
      if (!session) throw new HttpError(401, 'Sign in to continue.')
      req.user = getUser(session.user_id)
      next()
    },
    async register(req, res) {
      const name = requiredText(req.body.name, 'Name', 2, 80)
      const email = validateEmail(req.body.email)
      const password = validatePassword(req.body.password)
      if (
        ['manager@supconnect.test', 'student@supconnect.test'].includes(email)
      )
        throw new HttpError(409, 'This address is reserved for a demo account.')
      const { changes, lastInsertRowid } = db
        .prepare(
          `
        INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?) ON CONFLICT(email) DO NOTHING
      `,
        )
        .run(name, email, hashPassword(password))
      if (!changes)
        throw new HttpError(
          409,
          'An account already exists for this email. Sign in to continue.',
        )
      startSession(req, res, lastInsertRowid)
      const user = getUser(lastInsertRowid)
      const delivery = await verification.issue(user)
      res.status(201).json({ user, delivery })
    },
    login(req, res) {
      const email = validateEmail(req.body.email)
      const password = validatePassword(req.body.password)
      const row = db
        .prepare('SELECT id, password_hash FROM users WHERE email = ?')
        .get(email)
      const expected = row?.password_hash ?? dummyHash
      const actual = hashPassword(password, expected.split(':')[0])
      if (
        !timingSafeEqual(Buffer.from(actual), Buffer.from(expected)) ||
        !row
      ) {
        throw new HttpError(401, 'Email or password is incorrect.')
      }
      startSession(req, res, row.id)
      res.json({ user: getUser(row.id) })
    },
    logout(req, res) {
      clearSession(req)
      res.clearCookie(cookieName, cookieOptions).status(204).end()
    },
  }
}
