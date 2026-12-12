# SUP’CONNECT

**Student life at the Higher School of Communication of Tunis**  
Group 12 · Karim Mnasri and Mohamed Kchaou

SUP’CONNECT brings SUP’COM’s student clubs together in one campus portal. Students can discover clubs, meet their committees, join events, and track their activities. Club organizers can manage their club pages, publish events, and record attendance.

## Run the website

Use Node.js 24.15 or newer in the 24.x line, or Node.js 26 or newer. Check your version with `node -v`. Extract the ZIP, open a terminal in the extracted folder that contains `package.json`, and run:

```bash
npm start
```

Open **http://127.0.0.1:3001**. The ZIP includes the compiled Vue application, the bundled Express server, all media and a SQLite database template. This command runs the packaged site offline without installing dependencies. Stop the server with Ctrl+C.

On first launch, the database creates six sample clubs, twelve officers and seven events scheduled relative to that launch. Future launches keep your changes and the original event dates. Event times use Tunis time. All sample event details and contact addresses are demonstration data.

## Try the student and manager accounts

Select **Sign in** and choose a demo button, or use the credentials below. Both accounts have already verified their email addresses.

| Account           | Email                     | Password          |
| ----------------- | ------------------------- | ----------------- |
| Student           | `student@supconnect.test` | `CampusDemo2026!` |
| Tech Club manager | `manager@supconnect.test` | `CampusDemo2026!` |

1. Open **Discover** for the campus entrance photograph. Navigate to **Clubs**, **Calendar** and **Teasers** to see each area’s photographic background. Open the appearance menu for light, dark or system mode. The interface respects reduced-motion preferences.
2. Open **Teasers**, select a film and use the player's captions control for English captions. Each sample event has its own ten-second film, soundtrack and poster. Open **Event details & registration** to book.
3. Sign in as the student. Open **My space → My profile** to upload a personal photo. The same portrait appears in the dashboard and account menu. Join a club, reserve a place and open the header bell to see your notifications.
4. Sign in as the manager. Under **My space → Tech Club**, edit an officer’s name, role or portrait. Publish an event, then choose **Edit** to attach an H.264 MP4 up to 20 MB. Open **Participants** for the Python Workshop and mark Alex Student as attended.
5. Return to the student account. The attendance update appears in the inbox and unlocks the Tech stamp in the campus passport. Save an event in **My planner** to export it to a calendar. A bookmark leaves the event’s seat count unchanged.

The directory also offers an interest-based club finder. The journal includes short films, photo galleries and illustrated guides.

## Create and verify a new account

Select **Sign in → Create account**. The server generates a single-use email link valid for 30 minutes. Open the link and select **Verify email** to enable memberships and event registrations.

### Send verification emails with Resend

For the classroom demo, Resend's test sender delivers verification emails to the Gmail or Outlook address associated with your Resend account. The site can run locally and the message still arrives in your inbox. [Resend test sender rules](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain)

1. Create a Resend API key with **Sending access**. [Resend API keys](https://resend.com/docs/dashboard/api-keys/introduction)
2. Open or create `.env` in the project root and set the values below. Replace `your_resend_api_key` with your key and keep it in your local `.env`. [Resend SMTP settings](https://resend.com/docs/send-with-smtp)

   ```dotenv
   SMTP_HOST=smtp.resend.com
   SMTP_PORT=465
   SMTP_SECURE=1
   SMTP_USER=resend
   SMTP_PASS=your_resend_api_key
   MAIL_FROM="SUP'CONNECT <onboarding@resend.dev>"
   ```

3. Restart the site. Register with the exact email address on your Resend account, or sign in to your existing unverified account and select **Resend verification email**. Open **Verify your SUP’CONNECT email** in your inbox and follow the link on the computer running the site. Check Spam or Junk if the message is missing.

Leave `PUBLIC_BASE_URL` unset to use the local site URL. To open a verification link from another device, set `PUBLIC_BASE_URL` to a URL that points to the site and is reachable from that device.

To send to other recipients, add and verify a sending domain in Resend and change `MAIL_FROM` to an address on that domain. [Resend domain setup](https://resend.com/docs/add-a-domain)

### Local classroom demo

Without SMTP settings, the demo writes private `.eml` files to `server/data/mailbox/`. Operators can use `npm run mailbox` to list demo links or `npm run mailbox -- your-address@example.com` to filter by recipient. If delivery fails, the account stays available for another attempt. After a successful send, wait one minute before resending.

## Work on the source

Vue 3 components keep the gallery, video player, club cards and account controls consistent across views. Vue Router handles navigation and changing scenes. Vite builds the client and serves it during development. Express handles the JSON API, media uploads, sessions and email workflows. Node’s built-in SQLite driver stores data in one file.

From the project folder, run:

```bash
npm ci
npm run dev
```

Open **http://127.0.0.1:5173** for the live development site. Vite forwards API requests to the Express server on port 3001. Stop the packaged server before starting development if both would use that port. With `PUBLIC_BASE_URL` unset, verification links automatically use port 5173 during development and port 3001 for the packaged site.

| Folder or file                                  | What it contains                                                                                                                      |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `client/src/views/`                             | Pages for discovery, clubs, events, the teaser room, journal, authentication, verification, student dashboards and manager tools      |
| `client/src/components/`                        | Reusable navigation, changing backdrops, galleries, video players, leadership profiles, photo uploads, notification bell and passport |
| `client/src/assets/`, `router/`, `services/`    | Styles and local font declarations, route definitions, API calls, scene choices and account state inside `client/src/`                |
| `client/public/images/`, `portraits/`, `media/` | The school logo and campus pictures, sample portraits, locally served event teasers and journal films inside `client/public/`         |
| `server/`                                       | Express routes, authentication, data validation, email delivery, notifications, media handling, SQLite schema and seed data           |
| `server/data/supconnect.sqlite`                 | The working SQLite file. The ZIP starts with the schema and the first launch adds sample records.                                     |
| `shared/`                                       | Photo catalogs and teaser metadata used by the server and client                                                                      |
| `scripts/`                                      | The release builder and local mailbox command                                                                                         |
| `test/`                                         | API and email integration tests, plus Vue interaction tests using an emulated document                                                |
| `client/dist/`, `release/`                      | Production frontend and bundled Node server used by `npm start`. Third-party dependency notices are in `release/THIRD-PARTY.txt`.     |
| `package.json`, `package-lock.json`             | Project commands and locked versions. `npm ci` creates the development dependencies in `node_modules/`.                               |

To inspect the data, start the project once, then open `sqlite3 server/data/supconnect.sqlite` in another terminal if the SQLite CLI is installed. Try `.tables` and `SELECT name, role FROM club_officers ORDER BY club_id, position;`.

### Build and check

```bash
npm test
npm run test:ui
npm run format:check
```

The API tests include a loopback SMTP relay, one-use and expired tokens, notification ownership, officer and student uploads, video seeking and database migration. The UI tests exercise the built Vue app against Express, including both demo roles. To rebuild the portable version after editing the source, run `npm run build`, then `npm start`.

### Optional settings

The process reads its configuration from the root `.env` file or environment. `DATA_FILE` selects another SQLite file. `MAILBOX_DIR` selects a local mailbox directory. `DEMO_ACCOUNTS=0` on a fresh database creates sample clubs and events without the two shared accounts. `HOST` and `PORT` select the listening interface and port. For an HTTPS deployment, set `COOKIE_SECURE=1`. Use a persistent writable volume for SQLite and keep secrets and personal data outside source control.

## Media and credits

The school supplied its official SUP’COM wordmark and daytime photograph of the entrance. The home page uses a blue-hour interpretation of that image. The daytime original is visible in the campus gallery. The photo stage uses crossfades and pointer-responsive perspective. It is a photographic treatment of the campus.

The initial twelve officers are fictional chairs and vice chairs. Profiles without an uploaded photo show initials. Club managers can update names and roles and upload their committee's photos.

The club, calendar and journal pages use real stock photographs to illustrate activities. They load from Pexels when online and use the packaged illustrations if the images are unavailable. The original event teasers and films play locally. Barlow Condensed, Inter and Lucide provide the type and interface icons. [Pexels photo license](https://www.pexels.com/license/)

| Activity   | Photo sources                                                                                                                                                                                                                                                                                                                                                                   |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Technology | [Arduino project](https://www.pexels.com/photo/close-up-of-team-working-on-arduino-project-33373082/), [pair programming](https://www.pexels.com/photo/two-women-looking-at-the-code-at-laptop-1181263/), [soldering](https://www.pexels.com/photo/a-person-holding-a-soldering-gun-6754837/)                                                                                   |
| Media      | [Photographer](https://www.pexels.com/photo/a-person-holding-a-camera-18045357/), [street photography](https://www.pexels.com/photo/a-photographer-taking-pictures-on-the-street-25205100/), [video editing](https://www.pexels.com/photo/editor-working-on-a-computer-8100060/), [camera close-up](https://www.pexels.com/photo/person-taking-photograph-with-camera-8114397/) |
| Sports     | [Outdoor basketball](https://www.pexels.com/photo/sporty-diverse-men-playing-basketball-on-sports-ground-5384572/), [indoor game](https://www.pexels.com/photo/dynamic-basketball-game-action-indoors-30049693/)                                                                                                                                                                |
| Gardening  | [Seed trays](https://www.pexels.com/photo/close-up-shot-of-a-person-gardening-7728968/), [tree planting](https://www.pexels.com/photo/people-planting-plant-together-5029923/)                                                                                                                                                                                                  |
| Art        | [Printmaker](https://www.pexels.com/photo/creative-young-ethnic-craftsman-working-with-screen-printing-in-workshop-3966277/), [screen printing workshop](https://www.pexels.com/photo/textile-workshop-with-screen-printing-frames-in-apucarana-32641559/)                                                                                                                      |
| Innovation | [Brainstorming](https://www.pexels.com/photo/people-around-a-table-brainstorming-6913338/), [project team](https://www.pexels.com/photo/photo-of-two-men-and-a-woman-working-on-a-project-8837524/)                                                                                                                                                                             |
