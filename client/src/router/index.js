import { nextTick } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import { loadSession, session } from '../services/session.js'

export const router = createRouter({
  history: createWebHistory(),
  scrollBehavior(to, from, saved) {
    if (saved) return saved
    if (to.path !== from.path) return { top: 0 }
  },
  routes: [
    { path: '/', name: 'home', component: HomeView },
    {
      path: '/teasers',
      name: 'teasers',
      component: () => import('../views/TeasersView.vue'),
      meta: { title: 'Event teasers' },
    },
    {
      path: '/verify-email',
      name: 'verify',
      component: () => import('../views/VerifyView.vue'),
      meta: { title: 'Verify email' },
    },
    {
      path: '/clubs',
      name: 'clubs',
      component: () => import('../views/ClubsView.vue'),
      meta: { title: 'Clubs' },
    },
    {
      path: '/clubs/finder',
      name: 'finder',
      component: () => import('../views/ClubFinderView.vue'),
      meta: { title: 'Club finder' },
    },
    {
      path: '/journal',
      name: 'journal',
      component: () => import('../views/JournalView.vue'),
      meta: { title: 'Campus journal' },
    },
    {
      path: '/journal/stories/:slug',
      name: 'story',
      component: () => import('../views/StoryView.vue'),
      meta: { title: 'Field guide' },
    },
    {
      path: '/journal/films/:slug',
      name: 'film',
      component: () => import('../views/FilmView.vue'),
      meta: { title: 'Screening room' },
    },
    {
      path: '/clubs/:slug',
      name: 'club',
      component: () => import('../views/ClubView.vue'),
      meta: { title: 'Club details' },
    },
    {
      path: '/events',
      name: 'events',
      component: () => import('../views/EventsView.vue'),
      meta: { title: 'Events' },
    },
    {
      path: '/events/:slug',
      name: 'event',
      component: () => import('../views/EventView.vue'),
      meta: { title: 'Event details' },
    },
    {
      path: '/contact',
      name: 'contact',
      component: () => import('../views/ContactView.vue'),
      meta: { title: 'Contact' },
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('../views/AuthView.vue'),
      meta: { title: 'Log in' },
    },
    {
      path: '/register',
      name: 'register',
      component: () => import('../views/AuthView.vue'),
      meta: { title: 'Create account' },
    },
    {
      path: '/dashboard',
      component: () => import('../views/DashboardLayout.vue'),
      meta: { protected: true },
      children: [
        {
          path: '',
          name: 'dashboard',
          component: () => import('../views/DashboardView.vue'),
          meta: { title: 'Dashboard' },
        },
        {
          path: 'notifications',
          name: 'notifications',
          component: () => import('../views/NotificationsView.vue'),
          meta: { title: 'Notifications' },
        },
        {
          path: 'planner',
          name: 'planner',
          component: () => import('../views/PlannerView.vue'),
          meta: { title: 'My planner' },
        },
        {
          path: 'profile',
          name: 'profile',
          component: () => import('../views/ProfileView.vue'),
          meta: { title: 'My profile' },
        },
        {
          path: 'clubs',
          name: 'my-clubs',
          component: () => import('../views/MyClubsView.vue'),
          meta: { title: 'My clubs' },
        },
        {
          path: 'registrations',
          name: 'registrations',
          component: () => import('../views/RegistrationsView.vue'),
          meta: { title: 'My registrations' },
        },
        {
          path: 'manage/:slug',
          name: 'manage',
          component: () => import('../views/ManageView.vue'),
          meta: { title: 'Manage club' },
        },
        {
          path: 'manage/:slug/events/new',
          name: 'create-event',
          component: () => import('../views/EventFormView.vue'),
          meta: { title: 'Create event' },
        },
        {
          path: 'manage/:slug/events/:eventSlug/edit',
          name: 'edit-event',
          component: () => import('../views/EventFormView.vue'),
          meta: { title: 'Edit event' },
        },
        {
          path: 'manage/:slug/events/:eventSlug/participants',
          name: 'participants',
          component: () => import('../views/ParticipantsView.vue'),
          meta: { title: 'Participants' },
        },
      ],
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('../views/NotFoundView.vue'),
      meta: { title: 'Page not found' },
    },
  ],
})

router.beforeEach(async (to) => {
  if (!to.meta.protected) return
  try {
    await loadSession()
  } catch {
    return { name: 'login', query: { next: to.fullPath } }
  }
  if (!session.user) return { name: 'login', query: { next: to.fullPath } }
})

router.afterEach((to, from, failure) => {
  if (failure) return
  document.title = to.meta.title
    ? `${to.meta.title} | SUP’CONNECT`
    : 'SUP’CONNECT | Campus life at SUP’COM'
  if (from.name && to.path !== from.path) {
    nextTick(() =>
      document.getElementById('main-content')?.focus({ preventScroll: true }),
    )
  }
})
