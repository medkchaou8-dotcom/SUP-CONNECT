# Objective 4 review

SUP’CONNECT · Groupe 12 · 21 November 2026

## What changed

The homepage still leads to the club directory and campus calendar. Public detail pages, account forms, the student dashboard and the club-management sidebar follow the same navigation as the previous release.

- **Appearance.** A header control sets the entire site to System, Light or Dark. Its radio options work with the keyboard. The selection is applied before the first paint, survives a reload, and synchronizes between tabs.
- **Photography.** Each club has its own gallery. The homepage offers four photos and an optional slideshow. The school entrance is the original team-supplied photograph. Desktop pointer movement gives the sky, facade and steps different apparent depths. Touch screens and reduced-motion preferences use the still photograph. Activity photos are generated illustrations.
- **Event management.** Managers select a relevant photo from their club’s collection. The REST API validates the choice and SQLite stores it. The public list and event detail use matching thumbnail and cover versions. Older databases receive a small schema update automatically.
- **Loading.** The home page requests its campus image early. Galleries decode subsequent photos when requested. Responsive WebP images, local Latin font files, route-based code splitting, HTTP compression and long-lived caching of hashed bundles reduce transfers. Detail pages reserve space while the API responds.

## Browser and functional checks

| Check                 | Result                                                                                                                                                                                                                                 |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| API and SQLite        | Eight tests passed, including persistence, capacity, authorization, attendance, cover validation, an upgrade from the earlier schema and the production server.                                                                        |
| Vue interaction suite | Passed navigation, search and filters, login and registration, profile editing, participation, contact, event creation/editing/deletion, theme selection and event covers. Run it with `npm run test:ui`.                              |
| Chromium 153.0.8010.0 | 112 route, width and theme combinations at 320, 390, 768 and 1440 CSS pixels. No horizontal page overflow, broken loaded images or uncaught page errors were observed.                                                                 |
| Firefox 153.0         | 24 route/width combinations at 390, 768 and 1440 CSS pixels, covering both palettes, gallery navigation, public screens and authenticated manager screens.                                                                             |
| Accessibility         | Fourteen axe scans across seven representative pages in both themes returned zero violations for the WCAG 2 A/AA and WCAG 2.1 AA tags tested. Keyboard focus, Escape, photo arrows and reduced motion were also exercised in Chromium. |
| Browser interactions  | Completed student membership and registration, attendance and event management in Chromium. Checked cross-tab theme changes, photo swiping, Play/Pause, event cover persistence and pointer-driven campus depth.                       |
| Release               | The production build, documented development entry point and Prettier checks passed.                                                                                                                                                   |

The viewport and touch checks used browser emulation. Safari and physical devices were outside the verified browser set.

## Lighthouse measurements

Lighthouse is a tool in Chrome DevTools that loads a page and checks speed, automated accessibility rules, browser best practices and search-engine basics. The following results come from Lighthouse 13.6.0 using headless Chromium 153, a local production build, and the standard simulated mobile and desktop profiles. Each row is a single navigation from a fresh browser. Scores are out of 100 and can vary between runs.

| Page            | Profile | Performance | Accessibility | Best practices | SEO | Largest contentful paint | Layout shift |
| --------------- | ------- | ----------- | ------------- | -------------- | --- | ------------------------ | ------------ |
| Home            | Mobile  | 96          | 100           | 100            | 100 | 2.56 s                   | 0.053        |
| Home            | Desktop | 100         | 100           | 100            | 100 | 0.52 s                   | 0.002        |
| Tech Club       | Mobile  | 98          | 100           | 100            | 100 | 2.41 s                   | 0.000        |
| Tech Club       | Desktop | 100         | 100           | 100            | 100 | 0.54 s                   | 0.000        |
| Python Workshop | Mobile  | 98          | 100           | 100            | 100 | 2.40 s                   | 0.000        |
| Python Workshop | Desktop | 100         | 100           | 100            | 100 | 0.53 s                   | 0.037        |

Largest contentful paint measures how long the largest visible image or text block takes to render. The layout-shift score measures unexpected movement during loading. In the initial mobile Tech Club run, the footer jumped when the API response arrived and the shift score was 0.258. Reserving space for the content brought it to 0.000 in the reported run.

Open either saved homepage report in a browser to inspect its screenshot and individual findings. [Mobile report](lighthouse/home-mobile.html) · [Desktop report](lighthouse/home-desktop.html)

To repeat the audit, run `npm run build` and `npm start`, open the site in Chrome and choose **DevTools → Lighthouse → Navigation**. Select Mobile or Desktop, then **Analyze page load**.

## Classroom demonstration

1. Start on Home, switch the appearance, move the pointer over the school photo, and advance to a club activity. Show the same view at phone width.
2. Open **Clubs**, filter the directory, then use **Demo student** to join a club. Register for an event and show its entry on the personal dashboard.
3. Sign in with **Demo club manager**. In **Tech Club**, edit an event’s cover and show it on the public event page. Open **Participants** to demonstrate attendance.
4. Open the saved mobile Lighthouse report. Explain the loading improvement, then show how the Vue components, Express handlers and SQLite tables support the demo.
