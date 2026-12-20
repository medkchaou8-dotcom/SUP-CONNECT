<script setup>
import ActivityPhoto from '../components/ActivityPhoto.vue'
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  Bookmark,
  BookmarkCheck,
  Download,
  ChevronLeft,
  CalendarDays,
  Clock3,
  MapPin,
  Ticket,
  UsersRound,
} from '@lucide/vue'
import { eventPhoto, photoSrcset } from '../services/photos.js'
import EventPlayer from '../components/EventPlayer.vue'
import FormFeedback from '../components/FormFeedback.vue'
import ResourceState from '../components/ResourceState.vue'
import { api } from '../services/api.js'
import {
  dateParts,
  fullDate,
  imagePath,
  isFinished,
  isUpcoming,
  plural,
  timeRange,
} from '../services/format.js'
import { loadSession, session } from '../services/session.js'
import { useResource } from '../services/useResource.js'

const route = useRoute()
const router = useRouter()
const {
  data: event,
  loading,
  error,
  refresh,
} = useResource(() => `/events/${encodeURIComponent(route.params.slug)}`)
const dashboard = useResource(() => (session.user ? '/me/dashboard' : null))
const cover = computed(() => event.value && eventPhoto(event.value))
const registered = computed(
  () =>
    dashboard.data.value?.registrations.some(
      (item) => item.slug === event.value?.slug,
    ) ?? false,
)
const date = computed(() =>
  event.value ? dateParts(event.value.startsAt) : {},
)
const saved = computed(
  () =>
    dashboard.data.value?.savedEvents.some(
      (item) => item.slug === event.value?.slug,
    ) ?? false,
)
const saving = ref(false)
async function toggleSave() {
  const slug = event.value.slug,
    wasSaved = saved.value
  saving.value = true
  problem.value = feedback.value = ''
  try {
    await loadSession()
    if (!session.user) {
      await router.push({ name: 'login', query: { next: route.fullPath } })
      return
    }
    await api('/me/planner/' + slug, { method: wasSaved ? 'DELETE' : 'POST' })
    if (event.value?.slug !== slug) return
    if (dashboard.data.value)
      dashboard.data.value.savedEvents = wasSaved
        ? dashboard.data.value.savedEvents.filter((item) => item.slug !== slug)
        : [...dashboard.data.value.savedEvents, event.value]
    else dashboard.refresh()
    feedback.value = wasSaved
      ? 'Bookmark removed.'
      : 'Bookmarked in your planner.'
  } catch (e) {
    if (event.value?.slug === slug) problem.value = e.message
  } finally {
    saving.value = false
  }
}
const busy = ref(false)
const feedback = ref('')
const problem = ref('')

watch(
  () => route.params.slug,
  () => {
    feedback.value = problem.value = ''
  },
)

async function toggleRegistration() {
  const slug = event.value.slug
  const wasRegistered = registered.value
  feedback.value = problem.value = ''
  busy.value = true
  try {
    await loadSession()
    if (!session.user) {
      await router.push({ name: 'login', query: { next: route.fullPath } })
      return
    }
    if (!wasRegistered && !session.user.emailVerified) {
      await router.push({ name: 'verify', query: { next: route.fullPath } })
      return
    }
    const result = await api(`/events/${slug}/registration`, {
      method: wasRegistered ? 'DELETE' : 'POST',
    })
    if (event.value?.slug !== slug) return
    event.value = result.event
    if (dashboard.data.value) {
      dashboard.data.value.registrations = wasRegistered
        ? dashboard.data.value.registrations.filter(
            (item) => item.slug !== slug,
          )
        : [
            ...dashboard.data.value.registrations,
            { ...result.event, registrationStatus: 'registered' },
          ]
    } else {
      dashboard.refresh()
    }
    feedback.value = wasRegistered
      ? 'Your registration was canceled.'
      : 'You’re registered. See you there!'
  } catch (error) {
    if (event.value?.slug !== slug) return
    problem.value = error.message
    if (error.status === 409) {
      try {
        const latest = await api(`/events/${slug}`)
        if (event.value?.slug === slug) event.value = latest
      } catch {
        // Keep the registration error visible if the follow-up request also fails.
      }
    }
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="shell detail-page">
    <RouterLink to="/events" class="back-link"
      ><ChevronLeft :size="17" /> All events</RouterLink
    >
    <ResourceState :loading="loading" :error="error" @retry="refresh">
      <template v-if="event">
        <section class="event-hero surface">
          <div class="event-hero-image">
            <ActivityPhoto
              :src="imagePath(cover.id)"
              :srcset="photoSrcset(cover)"
              sizes="(max-width: 700px) 100vw, 48vw"
              :alt="cover.alt"
              fetchpriority="high"
              :width="cover.width"
              :height="cover.height"
            />
            <time :datetime="event.startsAt" class="event-date"
              ><span>{{ date.month }}</span
              ><strong>{{ date.day }}</strong></time
            >
          </div>
          <div class="event-hero-info">
            <span class="chip" :class="'theme-' + event.theme">{{
              event.type
            }}</span>
            <h1>{{ event.title }}</h1>
            <RouterLink
              :to="{ name: 'club', params: { slug: event.clubSlug } }"
              class="text-link"
              >Hosted by {{ event.clubName }}
            </RouterLink>
            <div class="event-detail-meta">
              <div class="info-line">
                <CalendarDays :size="20" /><time :datetime="event.startsAt">{{
                  fullDate(event.startsAt)
                }}</time>
              </div>
              <div class="info-line">
                <Clock3 :size="20" />{{
                  timeRange(event.startsAt, event.endsAt)
                }}
                <span class="muted">(Tunis time)</span>
              </div>
              <div class="info-line">
                <MapPin :size="20" />{{ event.location }}
              </div>
            </div>
          </div>
        </section>
        <div class="detail-columns">
          <aside
            class="detail-panel surface detail-side"
            aria-label="Event registration"
          >
            <h2>Registration</h2>
            <div class="info-line">
              <UsersRound :size="20" />
              {{
                isUpcoming(event)
                  ? plural(event.available, 'spot') + ' available'
                  : isFinished(event)
                    ? 'Event finished'
                    : 'This event has started'
              }}
            </div>
            <span v-if="registered" class="chip chip-success">Registered</span>
            <button
              v-if="isUpcoming(event)"
              class="button full-button"
              :class="registered ? 'button-outline' : 'button-primary'"
              type="button"
              :disabled="
                busy ||
                saving ||
                dashboard.loading.value ||
                Boolean(dashboard.error.value) ||
                (!registered && event.available === 0)
              "
              @click="toggleRegistration"
            >
              <Ticket :size="18" />
              {{
                busy
                  ? 'Updating…'
                  : registered
                    ? 'Cancel registration'
                    : event.available
                      ? 'Register for event'
                      : 'Event full'
              }}
            </button>
            <button
              v-if="isUpcoming(event) || saved"
              class="button button-outline full-button"
              :aria-pressed="saved"
              :disabled="
                saving ||
                busy ||
                dashboard.loading.value ||
                Boolean(dashboard.error.value)
              "
              @click="toggleSave"
            >
              <BookmarkCheck v-if="saved" :size="17" /><Bookmark
                v-else
                :size="17"
              />{{ saved ? 'Remove bookmark' : 'Bookmark event' }}
            </button>
            <a
              class="calendar-download text-link"
              :href="'/api/calendar/event/' + event.slug"
              download
              ><Download :size="16" />Download calendar file</a
            >
            <FormFeedback
              :error="problem || dashboard.error.value"
              :success="feedback"
            />
            <button
              v-if="dashboard.error.value"
              class="text-link"
              type="button"
              @click="dashboard.refresh"
            >
              Retry registration check
            </button>
          </aside>
          <section class="detail-panel surface">
            <div v-if="event.teaser" class="event-detail-teaser">
              <p class="eyebrow">Event teaser</p>
              <EventPlayer :event="event" />
            </div>
            <h2>About the event</h2>
            <p class="multiline">{{ event.description }}</p>
          </section>
        </div>
      </template>
    </ResourceState>
  </div>
</template>
