import assert from 'node:assert/strict'
import { once } from 'node:events'
import { readdir, readFile } from 'node:fs/promises'
import { JSDOM, VirtualConsole } from 'jsdom'
import { createApp } from '../server/app.js'
import { openDatabase } from '../server/database.js'

const db = openDatabase(':memory:')
const verificationLinks = new Map()
const mailer = {
  mode: 'local',
  async sendVerification(to, url) {
    verificationLinks.set(to, url)
  },
}
const server = createApp(db, { mailer }).listen(0, '127.0.0.1')
await once(server, 'listening')
const base = `http://127.0.0.1:${server.address().port}`
const virtualConsole = new VirtualConsole()
const runtimeErrors = []
virtualConsole.on('jsdomError', (error) => runtimeErrors.push(error.message))
const { window } = new JSDOM(
  '<!doctype html><html lang="en"><body><div id="app"></div></body></html>',
  {
    url: base,
    pretendToBeVisual: true,
    virtualConsole,
  },
)
for (const key of [
  'window',
  'document',
  'history',
  'location',
  'navigator',
  'Document',
  'ShadowRoot',
  'Element',
  'HTMLElement',
  'SVGElement',
  'MutationObserver',
]) {
  Object.defineProperty(globalThis, key, {
    value: key === 'window' ? window : window[key],
    configurable: true,
  })
}
window.scrollTo = () => {}
globalThis.requestAnimationFrame = window.requestAnimationFrame.bind(window)
globalThis.cancelAnimationFrame = window.cancelAnimationFrame.bind(window)
globalThis.getComputedStyle = window.getComputedStyle.bind(window)
const realFetch = globalThis.fetch
const realError = console.error
console.error = (...items) => {
  runtimeErrors.push(items.map(String).join(' '))
  realError(...items)
}
let cookie = ''
globalThis.fetch = async (url, options = {}) => {
  const response = await realFetch(new URL(url, base), {
    ...options,
    headers: { ...options.headers, ...(cookie ? { cookie } : {}) },
  })
  const nextCookie = response.headers.get('set-cookie')
  if (nextCookie) cookie = nextCookie.split(';')[0]
  return response
}
const main = () => document.querySelector('main')
const text = (element) => element.textContent.replace(/\s+/g, ' ').trim()
const findText = (selector, content, scope = document) =>
  [...scope.querySelectorAll(selector)].find((item) => text(item) === content)

async function waitFor(predicate, description) {
  for (let i = 0; i < 200; i++) {
    const result = predicate()
    if (result) return result
    await new Promise((resolve) => setTimeout(resolve, 15))
  }
  throw new Error(
    `Timed out waiting for ${description}. URL: ${location.href}. Body: ${text(document.body).slice(0, 600)}`,
  )
}
const heading = (content) =>
  waitFor(() => findText('h1, h2, h3', content, main()), content)
const click = async (selector, content, scope = document) => {
  // Data-dependent actions stay disabled until their account checks finish.
  const target = await waitFor(() => {
    const element = findText(selector, content, scope)
    return element && !element.disabled ? element : null
  }, content + ' to become available')
  target.click()
}
const waitText = (content) =>
  waitFor(() => text(main()).includes(content), content)

function fill(selector, value) {
  const input = document.querySelector(selector)
  assert.ok(input, selector)
  input.value = value
  input.dispatchEvent(
    new window.Event(input.tagName === 'SELECT' ? 'change' : 'input', {
      bubbles: true,
    }),
  )
}
function submit(selector) {
  const form = document.querySelector(selector)
  assert.ok(form, selector)
  form.dispatchEvent(
    new window.Event('submit', { bubbles: true, cancelable: true }),
  )
}

try {
  const assets = await readdir(
    new URL('../client/dist/assets/', import.meta.url),
  )
  const bundle = assets.find((file) => /^index-.+\.js$/.test(file))
  await import(new URL(`../client/dist/assets/${bundle}`, import.meta.url))
  await waitFor(main, 'the first route to mount')
  await heading('Campus in motion.')
  await heading('Tech Club')
  assert.equal(document.querySelectorAll('.club-card').length, 3)
  const stage = document.querySelector('.campus-stage')
  assert.equal(stage.dataset.scene, 'campus-night')
  assert.equal(document.querySelector('.scene-choices'), null)
  await click('header a', 'Clubs')
  await waitFor(() => stage.dataset.scene === 'hardware', 'laboratory backdrop')
  const labPhoto = await waitFor(
    () =>
      stage.querySelector(
        'img[src^="https://images.pexels.com/photos/6754837/"]',
      ),
    'online laboratory photo',
  )
  labPhoto.dispatchEvent(new window.Event('error'))
  await waitFor(
    () => labPhoto.getAttribute('src') === '/images/hardware.webp',
    'bundled fallback for the laboratory photo',
  )
  await click('header a', 'Discover')
  await heading('Campus in motion.')
  await waitFor(
    () => stage.dataset.scene === 'campus-night',
    'main entrance backdrop',
  )
  const appearance = document.querySelector('.appearance-trigger')
  appearance.click()
  await waitFor(
    () => appearance.getAttribute('aria-expanded') === 'true',
    'appearance menu',
  )
  document.querySelector('input[name=appearance][value=dark]').click()
  await waitFor(
    () => document.documentElement.dataset.theme === 'dark',
    'dark appearance',
  )
  assert.equal(window.localStorage.getItem('supconnect.appearance'), 'dark')
  appearance.click()
  document.querySelector('button[aria-label="Next photo"]').click()
  await waitFor(
    () => text(document.querySelector('.gallery-caption')) === 'SUP’COM campus',
    'next gallery image',
  )
  document
    .querySelector('button[aria-label="Open photo contact sheet"]')
    .click()
  await waitFor(
    () => document.querySelector('dialog[open] .sheet-strip button'),
    'opened contact sheet',
  )
  document.querySelector('button[aria-label="Show Print workshop"]').click()
  await waitFor(
    () =>
      document
        .querySelector('dialog figcaption')
        ?.textContent.includes('Print workshop'),
    'selected contact sheet frame',
  )
  document
    .querySelector('button[aria-label="Close photo contact sheet"]')
    .click()
  await waitFor(
    () => !document.querySelector('dialog[open]'),
    'closed contact sheet',
  )
  const mobileMenu = document.querySelector('.mobile-toggle')
  mobileMenu.click()
  assert.equal(mobileMenu.getAttribute('aria-expanded'), 'false') // Vue updates the DOM on the next tick.
  await waitFor(
    () => mobileMenu.getAttribute('aria-expanded') === 'true',
    'open menu',
  )
  mobileMenu.dispatchEvent(
    new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
  )
  await waitFor(
    () => mobileMenu.getAttribute('aria-expanded') === 'false',
    'closed menu',
  )

  await click('header a', 'Teasers')
  await heading('The teaser room.')
  await waitFor(
    () => document.querySelectorAll('.screen-playlist a').length === 7,
    'seven teasers',
  )
  assert.equal(stage.dataset.scene, 'editing-suite')
  document
    .querySelector('.screen-playlist a[href*="campus-photo-walk"]')
    .click()
  await waitFor(
    () =>
      document.querySelector('.theatre-info h2')?.textContent ===
      'Campus Photo Walk',
    'playlist selection',
  )
  assert.equal(stage.dataset.scene, 'photo-walk')
  assert.match(
    document.querySelector('.event-player source').getAttribute('src'),
    /campus-photo-walk\.mp4$/,
  )
  assert.ok(document.querySelector('.event-player track'))
  await click('header a', 'Discover')
  await heading('Campus in motion.')
  await click('a', 'Find my club', main())
  await heading('Find your club.')
  await click('button', 'Tell a story')
  await click('button', 'Continue')
  await click('button', 'A camera')
  await click('button', 'Show my matches')
  await heading('Your matches')
  await heading('Media Club')
  await click('header a', 'Journal')
  await heading('Campus journal.')
  await click('.switcher a', 'Short films')
  await waitFor(
    () => document.querySelectorAll('.story-card').length === 0,
    'journal filtered to films',
  )
  document.querySelector('a[href="/journal/films/threshold"]').click()
  await heading('Threshold')
  await waitFor(
    () => document.querySelector('video track'),
    'video player and caption track',
  )
  assert.equal(
    document.querySelector('video track').getAttribute('srclang'),
    'en',
  )
  assert.equal(
    document.querySelector('video source').getAttribute('src'),
    '/media/films/threshold.mp4',
  )
  await click('header a', 'Journal')
  await heading('Campus journal.')
  document.querySelector('a[href="/journal/stories/ink-on-paper"]').click()
  await heading('Ink on paper.')
  await heading('Let two colours make a third')
  await click('header a', 'Discover')
  await heading('Campus in motion.')
  await click('a', 'Explore clubs', main())
  await heading('The club directory.')
  await heading('Media Club')
  assert.equal(document.querySelectorAll('.club-card').length, 6)
  fill('input[type=search]', 'media')
  await waitFor(
    () => document.querySelectorAll('.club-card').length === 1,
    'one filtered club',
  )
  fill('select', 'Technology')
  await heading('No clubs match your filters')
  await click('button', 'Clear filters')
  await heading('Green Club')
  document.querySelector('a[href="/clubs/green-club"]').click()
  await heading('Green Club')
  await waitFor(
    () => document.querySelectorAll('.officer-list .avatar').length === 2,
    'two officers',
  )
  await heading('Nour Guesmi')
  await waitText('Vice Chair')
  await click('button', 'Join this club')
  await heading('Welcome back')
  await click('button', 'Demo student')
  await heading('Green Club')
  await click('button', 'Join this club')
  await waitText('You joined Green Club.')

  document.querySelector('header a[href="/dashboard"]').click()
  await heading('My dashboard')
  assert.equal(document.querySelector('.sidebar-label'), null)
  assert.equal(
    text(document.querySelector('.dashboard-identity .user-photo')),
    'AS',
  )
  assert.equal(document.querySelectorAll('.stamps a').length, 6)
  await click('.sidebar-nav a', 'Notifications')
  await heading('Notifications')
  await waitText('You joined Green Club.')
  await click('button', 'Mark all as read')
  await waitFor(
    () => document.querySelectorAll('.inbox-list .is-unread').length === 0,
    'read inbox',
  )

  await click('.sidebar-nav a', 'My profile')
  await heading('My profile')
  const fields = document.querySelectorAll('.profile-form input')
  fields[2].value = 'Networks and Communications'
  fields[2].dispatchEvent(new window.Event('input', { bubbles: true }))
  submit('.profile-form')
  await waitText('Your profile was saved.')
  await click('.sidebar-nav a', 'My clubs')
  await heading('My clubs')
  document.querySelector('button[aria-label="Leave Green Club"]').click()
  await waitText('You left Green Club.')

  await click('header a', 'Calendar')
  await heading('Campus calendar.')
  await heading('Campus Photo Walk')
  await click('button', 'Month')
  await waitFor(() => document.querySelector('.month-grid'), 'month view')
  const firstMonth = text(document.querySelector('.month-heading h2'))
  document.querySelector('button[aria-label="Next month"]').click()
  await waitFor(
    () => text(document.querySelector('.month-heading h2')) !== firstMonth,
    'next month',
  )
  await click('button', 'This month')
  await waitFor(
    () => text(document.querySelector('.month-heading h2')) === firstMonth,
    'current month',
  )
  await click('button', 'Agenda')
  fill('.filter-events select', 'media-club')
  await waitFor(
    () => document.querySelectorAll('.event-row').length === 1,
    'one filtered event',
  )
  document.querySelector('a[href="/events/campus-photo-walk"]').click()
  await heading('Campus Photo Walk')
  await click('button', 'Bookmark event')
  await waitText('Bookmarked in your planner.')
  document.querySelector('header a[href="/dashboard"]').click()
  await heading('My dashboard')
  await click('.sidebar-nav a', 'My planner')
  await heading('My planner')
  await waitText('Campus Photo Walk')
  assert.ok(document.querySelector('a[href="/api/me/planner/calendar"]'))
  await click('button', 'Remove bookmark')
  await waitText('Bookmark removed.')
  assert.equal(
    document.querySelector('a[href="/events/campus-photo-walk"]'),
    null,
  )
  await click('header a', 'Calendar')
  await heading('Campus Photo Walk')
  document.querySelector('a[href="/events/campus-photo-walk"]').click()
  await heading('Campus Photo Walk')
  await click('button', 'Register for event')
  await waitText('You’re registered.')
  await click('button', 'Cancel registration')
  await waitText('Your registration was canceled.')

  await click('button', 'Bookmark event')
  await waitText('Bookmarked in your planner.')
  const photoWalk = db
    .prepare(
      "SELECT starts_at, ends_at FROM events WHERE slug = 'campus-photo-walk'",
    )
    .get()
  const setPhotoWalkDates = db.prepare(
    "UPDATE events SET starts_at = ?, ends_at = ? WHERE slug = 'campus-photo-walk'",
  )
  setPhotoWalkDates.run(
    new Date(Date.now() - 7200000).toISOString(),
    new Date(Date.now() - 3600000).toISOString(),
  )
  await click('header a', 'Calendar')
  document.querySelector('header a[href="/dashboard"]').click()
  await heading('My dashboard')
  await click('.sidebar-nav a', 'My planner')
  await heading('Past bookmarks')
  document
    .querySelector('.planner-list a[href="/events/campus-photo-walk"]')
    .click()
  await heading('Campus Photo Walk')
  await waitText('This event has started')
  await waitFor(
    () => findText('button', 'Remove bookmark', main()),
    'past event bookmark action',
  )
  document.querySelector('header a[href="/dashboard"]').click()
  await heading('My dashboard')
  await click('.sidebar-nav a', 'My planner')
  await click('button', 'Remove bookmark')
  await waitText('Bookmark removed.')
  assert.equal(
    document.querySelector('a[href="/events/campus-photo-walk"]'),
    null,
  )
  setPhotoWalkDates.run(photoWalk.starts_at, photoWalk.ends_at)
  await click('header a', 'Calendar')
  await heading('Campus calendar.')

  document.querySelector('footer a[href="/contact"]').click()
  await heading('Contact SUP’CONNECT')
  fill('.contact-form input[autocomplete=name]', 'DOM Student')
  fill('.contact-form input[type=email]', 'dom@example.test')
  fill(
    '.contact-form textarea',
    'I have a question about the club meeting schedule.',
  )
  submit('.contact-form')
  await waitText('Your message has been saved.')

  document.querySelector('header a[href="/dashboard"]').click()
  await heading('My dashboard')
  await click('button', 'Sign out')
  await heading('Campus in motion.')
  await click('header a', 'Sign in')
  await heading('Welcome back')
  await click('button', 'Demo club manager')
  await heading('My dashboard')
  await click('.sidebar-nav a', 'Tech Club')
  await heading('Manage Tech Club')
  document.querySelector('a[href$="python-workshop/participants"]').click()
  await heading('Participants & attendance')
  await waitFor(
    () => document.querySelector('.participants-table select'),
    'participant attendance',
  )
  fill('.participants-table select', 'attended')
  await waitText('Attendance saved for Alex Student.')
  await click('a', 'Club management')

  await click('a', 'Create event')
  await heading('Create event')
  await waitFor(
    () => document.querySelector('form.stack-form'),
    'new event form',
  )
  const date = new Date(Date.now() + 12 * 86400000).toISOString().slice(0, 10)
  fill('form.stack-form input', 'DOM QA Workshop')
  fill('form.stack-form select', 'Workshop')
  const dateFields = document.querySelectorAll('input[type=datetime-local]')
  for (const [index, time] of ['10:00', '12:00'].entries()) {
    dateFields[index].value = `${date}T${time}`
    dateFields[index].dispatchEvent(
      new window.Event('input', { bubbles: true }),
    )
  }
  const locationField = document.querySelectorAll('form.stack-form input')[3]
  locationField.value = 'DOM QA Lab'
  locationField.dispatchEvent(new window.Event('input', { bubbles: true }))
  fill('form.stack-form input[type=number]', '25')
  fill(
    'form.stack-form textarea',
    'A test workshop created through the management interface.',
  )
  document.querySelector('input[name=event-cover][value=hardware]').click()
  submit('form.stack-form')
  await heading('Manage Tech Club')
  const created = await waitFor(
    () =>
      [...document.querySelectorAll('.management-event')].find((item) =>
        text(item).includes('DOM QA Workshop'),
      ),
    'newly created event',
  )
  await click('a', 'Edit', created)
  await heading('Edit event')
  await waitFor(
    () =>
      document.querySelector('form.stack-form input')?.value ===
      'DOM QA Workshop',
    'prefilled edit form',
  )
  assert.equal(
    document.querySelector('input[name=event-cover]:checked').value,
    'hardware',
  )
  fill('form.stack-form input', 'Edited DOM QA Workshop')
  const teaser = new File(
    [
      await readFile(
        new URL(
          '../client/public/media/teasers/python-workshop.mp4',
          import.meta.url,
        ),
      ),
    ],
    'workshop.mp4',
    { type: 'video/mp4' },
  )
  const teaserInput = document.querySelector('.teaser-editor input[type=file]')
  Object.defineProperty(teaserInput, 'files', { value: [teaser] })
  teaserInput.dispatchEvent(new window.Event('change', { bubbles: true }))
  await waitText('The new teaser is ready to watch.')
  await click('button', 'Remove uploaded teaser')
  await waitText('Uploaded teaser removed.')
  assert.equal(
    document.querySelector('form.stack-form input').value,
    'Edited DOM QA Workshop',
  )
  submit('form.stack-form')
  await heading('Manage Tech Club')
  const remove = await waitFor(
    () =>
      document.querySelector(
        'button[aria-label="Delete Edited DOM QA Workshop"]',
      ),
    'edited event',
  )
  remove.click()
  await click('button', 'Confirm delete')
  await waitText('Edited DOM QA Workshop was deleted.')

  await click('button', 'Sign out')
  await heading('Campus in motion.')
  await click('header a', 'Sign in')
  await click('.auth-switch a', 'Create account')
  await heading('Create your account')
  fill('input[autocomplete=name]', 'New DOM Student')
  fill('input[type=email]', 'new-dom@example.test')
  fill('#account-password', 'Password123!')
  const confirm = document.querySelectorAll('input[type=password]')[1]
  confirm.value = 'Password123!'
  confirm.dispatchEvent(new window.Event('input', { bubbles: true }))
  submit('.auth-content form')
  await heading('Check your email')
  await waitText('Local demo mailbox')
  const link = new URL(verificationLinks.get('new-dom@example.test'))
  window.history.pushState({}, '', link.pathname + link.hash)
  window.dispatchEvent(new window.PopStateEvent('popstate'))
  await heading('Confirm your email')
  await click('button', 'Verify email')
  await heading('Email confirmed')
  await click('a', 'Continue')
  await heading('My dashboard')
  assert.deepEqual(runtimeErrors, [])
  console.log(
    'Built Vue UI passed route backdrops, teaser playlist, officer cards, student photo, passport, notifications, email confirmation, gallery, journal, finder, calendar, planner and manager workflows in an emulated DOM.',
  )
} finally {
  console.error = realError
  window.close()
  await new Promise((resolve) => server.close(resolve))
  db.close()
}
