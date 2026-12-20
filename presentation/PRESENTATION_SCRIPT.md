# SUP’CONNECT — presentation speaking notes

Suggested length: **8–10 minutes**. Divide the speaking roughly equally: Karim presents slides 1–8; Mohamed presents slides 9–18. Swap any section you prefer, but keep the challenges and lessons explicit. The script follows the PDF and PowerPoint slide order.

## Slide 1 — SUP’CONNECT

**Karim:** “Hello. We are Karim Mnasri and Mohamed Kchaou from Group 12. SUP’CONNECT is our web application for student life at SUP’COM. We built it to connect students with clubs, events, and the people organizing them.”

## Slide 2 — The project

**Karim:** “The project brings club information, events, event teasers, and a campus journal into one portal. A student can discover a club, register for an event, and follow their activity. A club manager can update the club and organize events.”

## Slide 3 — The problem we addressed

**Karim:** “The problem we focused on was fragmentation. Students need a clear place to find club and event information, and they need a simple way to act on it. Club organizers also need tools to manage activities. We wanted a connected flow instead of separate information pages.”

## Slide 4 — Our goals

**Karim:** “We set four goals: include all six clubs, connect student actions to stored data, restrict management access to assigned clubs, and make the site feel consistent across pages. These goals guided both the interface and backend.”

## Slide 5 — Student features

**Karim:** “Students can browse clubs or answer an interest quiz to find a community. They can filter the event calendar, read event details, join a club, register for an event, receive notifications, and save events in a planner. The journal and teasers add a visual way to explore campus life.”

## Slide 6 — Club manager features

**Karim:** “Managers have a separate workspace. They can update club details and officers, publish events, attach video teasers, view participants, and record attendance. The server checks their club assignment for each management request.”

## Slide 7 — Technical architecture

**Karim:** “The frontend uses Vue 3, Vue Router, and Vite. It sends requests to an Express API running on Node.js. SQLite stores accounts, clubs, events, registrations, and notifications. The server also handles sessions, email verification, media, and access checks.”

## Slide 8 — A full data flow

**Karim:** “Here is the registration flow. Vue sends a POST request when a student registers for CTF War. Express checks the login session, email verification, and capacity. SQLite stores the registration and creates a notification. The frontend then shows the updated registration in the student dashboard.”

## Slide 9 — Challenge: date and time logic

**Mohamed:** “One challenge was event time. Data is stored as timestamps, but students need to see Tunis local time. We also had to distinguish an event that is upcoming, one that is still in progress, and one that has finished. We found that checking only the start time incorrectly marked an ongoing event as past.”

## Slide 10 — Solution: consistent event states

**Mohamed:** “We solved this with a shared end-time check. An event is finished only after its end time. The calendar now labels finished events, and the event catalog keeps events that are still in progress with the upcoming group. We also corrected the next-seven-days filter so it excludes past events.”

## Slide 11 — Challenge: roles and permissions

**Mohamed:** “Another challenge was separating student and manager permissions. The interface can hide management buttons, but that alone is not security. We needed to prevent a student from calling management endpoints directly and prevent a manager from editing a different club.”

## Slide 12 — Solution: server-side access checks

**Mohamed:** “The server now verifies the session and checks the manager-to-club relationship on protected routes. Joining clubs and registering for events also requires a verified email. Unauthorized requests receive an error from the backend, even if someone bypasses the interface.”

## Slide 13 — Challenge: database changes

**Mohamed:** “The catalog changed during development: club names and event details were revised, and event dates moved. Our challenge was to apply those updates without losing existing users, registrations, or local changes. Recreating the database every time would have removed important test data.”

## Slide 14 — Solution: safe database migrations

**Mohamed:** “We added versioned SQLite migrations. Each migration records that it has run, so a date or catalog update is applied once. A fresh database receives the current sample data, while an existing database keeps its accounts and registrations. We checked database integrity and foreign-key relationships.”

## Slide 15 — Challenge: media and responsiveness

**Mohamed:** “Photos and video made the experience more engaging, but they also introduced practical challenges. Large images can slow pages, external photo links may fail offline, and layered visual effects can feel heavy on a phone or for someone who prefers less motion.”

## Slide 16 — What we learned

**Mohamed:** “We learned to think across the whole application. A button is only complete when the frontend, API, permissions, database update, and visible feedback all work together. We gained practice in Vue, API validation, relational data, migrations, testing, media handling, and accessibility choices such as reduced motion.”

## Slide 17 — Teamwork and next steps

**Mohamed:** “We divided the demonstration so we could work remotely: Karim shows a student registration on Windows, and I show manager event creation on Ubuntu. Each recording shows the browser request and the saved database record. We will combine the clips, review the result together, and check that the viewing link works.”

## Slide 18 — Thank you

**Both:** “SUP’CONNECT connects students with campus life. Thank you for listening.”

## Submission reminder

Submit the complete source folder and this presentation using the professor’s requested method. Submit **only the accessible link** to the demonstration video. Do not describe the video as complete until it has been recorded and uploaded.
