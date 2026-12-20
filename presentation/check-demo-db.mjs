import { DatabaseSync } from 'node:sqlite'

const [mode, path] = process.argv.slice(2)
if (!['student', 'manager'].includes(mode) || !path) {
  console.error(
    'Usage: node presentation/check-demo-db.mjs student|manager DATABASE_FILE',
  )
  process.exit(1)
}

const db = new DatabaseSync(path, { readOnly: true })
try {
  const row =
    mode === 'student'
      ? db
          .prepare(
            `SELECT u.name AS student, e.title AS event, r.status
             FROM registrations r
             JOIN users u ON u.id = r.user_id
             JOIN events e ON e.id = r.event_id
             WHERE u.email = 'student@supconnect.test'
               AND e.slug = 'ctf-war'`,
          )
          .get()
      : db
          .prepare(
            `SELECT c.name AS club, e.title AS event, e.type,
                    e.starts_at AS startsAt, e.capacity
             FROM events e
             JOIN clubs c ON c.id = e.club_id
             WHERE e.title = 'Cybersecurity Demo Lab'
             ORDER BY e.id DESC LIMIT 1`,
          )
          .get()
  if (row) console.table([row])
  else console.log('No matching record yet. Complete the browser action first.')
} finally {
  db.close()
}
