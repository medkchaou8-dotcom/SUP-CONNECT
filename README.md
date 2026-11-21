# SUP’CONNECT

Groupe 12 · Web Project · Objective 4  
Karim Mnasri and Mohamed Kchaou

SUP’CONNECT is an English-language portal for student life at SUP’COM. Visitors can explore clubs and events, students can join or register, and club managers can publish activities and record attendance. The navigation follows the Groupe 12 sitemap.

## Start the website

Install **Node.js 24 or later** with npm. Extract the ZIP, open a terminal inside `SUPCONNECT` (the folder containing `package.json`), and run these commands.

```sh
npm ci
npm run dev
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173). Vite serves the Vue interface and forwards API requests to Express. The backend creates and populates its SQLite database on first launch. Press Ctrl+C in the terminal to stop both servers.

To run the production build, stop the development servers and run the following from the same folder.

```sh
npm run build
npm start
```

Open [http://127.0.0.1:3001](http://127.0.0.1:3001). Express serves the built frontend and the API at the same address.

## Demo accounts

Use **Demo student** or **Demo club manager** on the login screen. You can also enter the credentials directly.

| Account      | Email                     | Password          | Access                                                       |
| ------------ | ------------------------- | ----------------- | ------------------------------------------------------------ |
| Student      | `student@supconnect.test` | `CampusDemo2026!` | Personal dashboard, club memberships and event registrations |
| Club manager | `manager@supconnect.test` | `CampusDemo2026!` | Student features and management of Tech Club                 |

## What to try

| Area              | Features                                                                                                                                                                                                                                                              |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Home              | Explore the featured clubs and upcoming events. The first gallery photo shows the actual SUP’COM entrance. Move a mouse over it to see the facade, sky and foreground shift at different depths.                                                                      |
| Appearance        | Use the circular appearance button in the header to select **System**, **Light** or **Dark**. The browser remembers the selection across pages and visits.                                                                                                            |
| Photography       | Browse homepage and club galleries with the arrows, keyboard or a horizontal swipe. The homepage also has a Play/Pause button. Touch devices show the original campus photo, and the reduced-motion setting keeps gallery changes instant and the campus photo still. |
| Public directory  | Search clubs by name and category. Filter events by organizer, type and date. Open a detail page for information, contact details or registration. The contact form stores messages in SQLite.                                                                        |
| Student dashboard | Create an account, edit a profile, join or leave a club, register for an event, cancel a booking and review registration history.                                                                                                                                     |
| Club management   | Edit club information, create or change events, choose each event’s cover photo, view participants and record attendance. A saved photo appears in the public event list and on the event page.                                                                       |

## How the project fits together

Vue 3 single-file components keep a page’s markup and interactions together. Vue Router handles navigation and loads most pages on demand. Express exposes the JSON API and checks membership, event capacity and club-manager permissions. The built-in Node.js SQLite driver stores data locally. The same photo catalog supplies the frontend image choices and the backend validation rules.

| Folder or file                      | Contents                                                                                         |
| ----------------------------------- | ------------------------------------------------------------------------------------------------ |
| `client/src/views/`                 | Public pages, login and registration, student dashboard and manager screens                      |
| `client/src/components/`            | Navigation, appearance control, galleries, campus depth effect, cards, forms and feedback        |
| `client/src/assets/`                | Global styles, light and dark palettes, responsive layouts, gallery design and font declarations |
| `client/public/images/`             | School logo, campus photograph, gallery photographs, thumbnails and favicon                      |
| `client/src/router/`                | URL-to-view mapping and dashboard access checks                                                  |
| `client/src/services/`              | API requests, account state, data loading, dates and responsive image helpers                    |
| `shared/photos.js`                  | Photo groups, captions, alternative text, dimensions and event defaults                          |
| `server/`                           | Express app, API handlers, validation, authentication, SQLite schema and seed data               |
| `server/data/`                      | The local SQLite file, created when the backend first starts                                     |
| `test/`                             | API, database migration and Vue interaction tests                                                |
| `docs/`                             | Objective 4 review and the measured mobile and desktop Lighthouse reports                        |
| `package.json`, `package-lock.json` | Commands and the exact dependency versions used by `npm ci`                                      |
| `node_modules/`                     | Vue, Express and the other packages installed locally by `npm ci`                                |

## SQLite and demo content

The default database file is `server/data/supconnect.sqlite`. It stores users, sessions, clubs, memberships, managers, events, registrations and contact messages. It starts with six example clubs and seven events dated relative to first launch. Bringing forward an earlier SUP’CONNECT database automatically adds support for event cover photos and preserves existing records. An empty `cover_id` means the event uses its default gallery photo.

The school logo and campus photograph were supplied by the project team. The other photographs are generated illustrations of club activities. Example contact addresses use the reserved `.test` domain. The contact form stores submissions locally. Event dates and times use the Tunis time zone.

To inspect the data from a terminal with the optional SQLite command-line tool installed, run `sqlite3 server/data/supconnect.sqlite` after starting the app at least once. At the SQLite prompt, enter the following.

```text
.tables
.headers on
.mode column
SELECT name, category FROM clubs;
SELECT title, location, cover_id FROM events;
.quit
```

Use `DATA_FILE` to select a different database path. With a fresh database, `DEMO_ACCOUNTS=0` turns off sample accounts. `HOST` and `PORT` configure the backend listener. `COOKIE_SECURE=1` enables HTTPS-only session cookies when serving through HTTPS.

## Verification

```sh
npm test
npm run test:ui
npm run format:check
```

The API tests exercise persistence, permissions, event capacity, attendance, cover selection and an upgrade from the previous SQLite schema. The UI command builds the production frontend and exercises the principal workflows against a temporary database. The review records additional checks in an actual browser and explains how to rerun Lighthouse. [Objective 4 review](docs/OBJECTIVE4_REVIEW.md)
