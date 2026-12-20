# SUP’CONNECT

Student life portal for SUP’COM · Group 12: Karim Mnasri and Mohamed Kchaou.

SUP’CONNECT brings six student clubs, their events, video teasers, and a campus journal into one site. Students can join clubs, register for events, save events, and see notifications. Club managers can update their assigned club, publish events, and record attendance.

## Run the project

Requires Node.js 24.15 or newer in the 24.x line, or Node.js 26 or newer.

```bash
npm start
```

Open [http://127.0.0.1:3001](http://127.0.0.1:3001). The first launch creates a SQLite database with sample clubs, events, and demo accounts. Stop the server with Ctrl+C.

For development, run `npm ci` once, then `npm run dev`. Open [http://127.0.0.1:5173](http://127.0.0.1:5173). Run `npm run build` after source changes to refresh the packaged site.

## Demo accounts

| Role                         | Email                     | Password          |
| ---------------------------- | ------------------------- | ----------------- |
| Student — Karim Mnasri       | `student@supconnect.test` | `CampusDemo2026!` |
| SC² manager — Mohamed Kchaou | `manager@supconnect.test` | `CampusDemo2026!` |

Both demo accounts have verified email addresses. To demonstrate the full data flow, sign in as Karim and register for a future event such as CTF War. Then sign in as Mohamed, open **My space → SC² → Participants**, and mark Karim as attended. Return to Karim's account to see the updated registration and notification.

## Email verification

New accounts need an email verification link before joining clubs or registering for events. For real inbox delivery, copy `.env.example` to `.env` and add a Resend SMTP key and an authorized sender address. Restart the server after editing `.env`. Never share the key.

Without SMTP settings, the site stores verification messages in `server/data/mailbox/`. Run `npm run mailbox` to list the local links. The demo accounts work without email setup.

## How a student becomes a club manager

A student first creates and verifies an account. An existing administrator then assigns that user to a club in SQLite. There is no self-service promotion button. With the server stopped, open `server/data/supconnect.sqlite` using SQLite and run:

```sql
INSERT OR IGNORE INTO club_managers (user_id, club_id)
SELECT u.id, c.id FROM users u, clubs c
WHERE u.email = 'student@example.com' AND c.slug = 'sc2-club';
```

Replace the email and club slug with the intended account and club. Start the server and sign in again; the club appears under **My space**. The manager can edit only assigned clubs.

## Project structure

| Path                       | Purpose                                                            |
| -------------------------- | ------------------------------------------------------------------ |
| `client/src/`              | Vue pages, reusable components, styles, router, and API calls      |
| `client/public/`           | Images, logos, and video files                                     |
| `server/`                  | Express API, authentication, permissions, email, and SQLite schema |
| `shared/`                  | Media catalogs shared by frontend and backend                      |
| `test/`                    | Automated API and catalog checks                                   |
| `client/dist/`, `release/` | Packaged site used by `npm start`                                  |
| `presentation/`            | Project slides and English speaking scripts                        |

Run `npm test` for the automated checks and `npm run format:check` for formatting. Local accounts and messages live in `server/data/`; email settings live in `.env`.

## Media credits

The project team supplied the SUP’COM logo, campus and club images, and the Campus Photo Walk teaser. Some supporting photos use [Pexels](https://www.pexels.com/license/) when online, with local copies available offline. The interface uses Inter, Barlow Condensed, and Lucide icons.
