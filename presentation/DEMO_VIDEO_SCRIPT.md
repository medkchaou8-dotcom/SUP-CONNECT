# SUP’CONNECT — two-person demonstration video

**Target length: 4 minutes 20 seconds.** Karim and Mohamed each record a separate clip of about 2 minutes 10 seconds. Each clip demonstrates one complete path through the frontend, Express API, and SQLite database. The clips use **separate local databases**; neither person needs to visit the other's computer.

## Shared recording setup

1. Record at 1920×1080 if possible, with browser zoom at 100%. Record the screen and your voice. Close personal tabs, notifications, and the `.env` file.
2. Work from the project folder. Stop any server already using port 3001. Open a browser at `http://127.0.0.1:3001` after starting your own server.
3. Use a **fresh temporary database for your clip**. This makes the demo repeatable without changing your real project database. Karim's file is in the Windows temporary folder; Mohamed's is in Ubuntu's `/tmp`. If you need a second take, stop the server, delete only your own demo database file, and start it again.
4. In the browser, open Developer Tools → **Network** → **Fetch/XHR**. Keep this panel closed during the introduction, then open it just before your main action. A visible API request and the SQLite query are the evidence the professor asked for.
5. Say the lines naturally. Short pauses while a page loads can be cut during editing. Do not show the demo password being typed if your recorder captures keystrokes.

## Clip 1 — Karim: student registration (0:00–2:10)

### Prepare

On **Windows 11**, open **PowerShell** in the project folder and run:

```powershell
$env:DATA_FILE = Join-Path $env:TEMP 'supconnect-karim-video.sqlite'
npm.cmd start
```

Open a **second PowerShell window** in the project folder with these commands ready, but do not run the second line until the video reaches the database step:

```powershell
$db = Join-Path $env:TEMP 'supconnect-karim-video.sqlite'
node presentation/check-demo-db.mjs student $db
```

The database check uses Node.js, which the project already requires; Karim does not need to install `sqlite3`. The demo account is `student@supconnect.test` with password `CampusDemo2026!`. On a fresh database, CTF War is scheduled in the future. Do a dry run **before** deleting the temporary database for your final take, so the final recording begins with no registration.

| Time      | Show and do exactly this                                                                                                                                | Say exactly this                                                                                                                                                                             |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0:00–0:20 | Show Discover and the SUP’COM photo.                                                                                                                    | “Hello, I’m Karim Mnasri. SUP’CONNECT brings SUP’COM clubs and events into one student portal. I’ll show how a student registration moves from the interface to the server and database.”    |
| 0:20–0:40 | Select **Clubs → SC²**, then **Calendar → CTF War**. Show event details and available places.                                                           | “Students can discover a club and open one of its events. This event page shows the organizer, date, location, and available seats.”                                                         |
| 0:40–1:00 | Select **Sign in**, log in with the **student demo** button, and return to CTF War. Open Developer Tools → Network → Fetch/XHR.                         | “I’m signing in with the verified student demo account. The site uses a session to identify me when I register.”                                                                             |
| 1:00–1:25 | Click **Register for event** once. In Network, select the `registration` request and show its URL, `POST` method, successful status, and JSON response. | “When I select Register for event, Vue sends a POST request to the Express API. The server checks my session, verification status, and the remaining capacity before accepting the booking.” |
| 1:25–1:45 | Close Developer Tools. Open **My space → My registrations**, then show the notification bell.                                                           | “The new registration appears in my dashboard, and the application creates a confirmation notification.”                                                                                     |
| 1:45–2:05 | Switch to the second terminal and run the prepared SQLite query. Point to Karim, CTF War, and `registered`.                                             | “Here is the same booking stored in SQLite. This confirms the complete path from the browser through the backend to the database.”                                                           |
| 2:05–2:10 | Leave the result visible for a moment.                                                                                                                  | “Mohamed will now demonstrate the club manager side.”                                                                                                                                        |

## Clip 2 — Mohamed: club manager publishes an event (2:10–4:20)

### Prepare

On **Ubuntu**, open a terminal in the project folder and run:

```bash
DATA_FILE=/tmp/supconnect-mohamed-video.sqlite npm start
```

Open a second terminal in the project folder with this command ready:

```bash
node presentation/check-demo-db.mjs manager /tmp/supconnect-mohamed-video.sqlite
```

The demo account is `manager@supconnect.test` with password `CampusDemo2026!`. Prepare the event form with: title **Cybersecurity Demo Lab**, type **Workshop**, a start time **at least one month in the future**, an end time **two hours later**, location **SUP’COM**, capacity **25**, and description **Practice cybersecurity challenges together in a guided workshop.** Select a cover image if desired. On a fresh database this event does not exist yet.

| Time      | Show and do exactly this                                                                                                                                           | Say exactly this                                                                                                                                                |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2:10–2:30 | Show the sign-in page and use the **manager demo** button. Open **My space → SC²**.                                                                                | “I’m Mohamed Kchaou. This account manages SC². The backend checks club permissions, so I can manage only the club assigned to me.”                              |
| 2:30–2:50 | Show the SC² management page and select **Create event**.                                                                                                          | “Here the club manager can update club information, manage officers, create events, and view participants.”                                                     |
| 2:50–3:15 | Fill the prepared event form. Briefly show the type, times, capacity, description, and cover. Open Developer Tools → Network → Fetch/XHR before submitting.        | “I’m creating a workshop with a future date and a limited number of seats. The form collects the information that will be validated by the API.”                |
| 3:15–3:40 | Click **Publish event** once. In Network, select the `/api/manage/sc2-club/events` request and show its `POST` method, successful status, and returned event data. | “The frontend sends this event to Express. The server verifies that I manage SC² and checks the form values before writing the new event to SQLite.”            |
| 3:40–3:55 | Close Developer Tools. Show the new event in **Club events**, then open **Calendar** and find it.                                                                  | “The published event now appears in the manager view and in the public calendar. Both pages read from the backend.”                                             |
| 3:55–4:15 | Switch to the second terminal and run the prepared SQLite query. Point to SC², the event title, type, date, and capacity.                                          | “The event is also stored in SQLite with the SC² club relationship, its schedule, and its capacity. This is the manager path from frontend to API to database.” |
| 4:15–4:20 | Return to the event page or leave the database result visible.                                                                                                     | “Together, these two flows show how students and managers interact through one application. Thank you.”                                                         |

## Join and submit the two clips

1. Save the recordings as `01-karim-student.mp4` and `02-mohamed-manager.mp4`. Keep the same resolution and frame rate if possible.
2. Share **only the two recordings** with each other using a private cloud folder or file transfer. Karim combines them in order, removes long loading pauses, and exports one MP4. Mohamed watches the final file and checks that the browser request, database result, and both voices are clear.
3. Karim uploads the final MP4 to Google Drive or an equivalent service. Mohamed opens the link in a private browser window to confirm that the professor can view it without requesting access.
4. Submit **only the working video link**, as the professor requested.

The temporary databases are independent. The student registration in Karim’s clip will not appear in Mohamed’s database, and the new manager event will not appear in Karim’s database. The video presents two separate examples of the same frontend–backend–database architecture.
