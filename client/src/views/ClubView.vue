<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  ChevronLeft,
  CalendarDays,
  Check,
  Mail,
  UserPlus,
  UsersRound,
} from '@lucide/vue'
import OfficerList from '../components/OfficerList.vue'
import EmptyState from '../components/EmptyState.vue'
import EventRow from '../components/EventRow.vue'
import FormFeedback from '../components/FormFeedback.vue'
import ResourceState from '../components/ResourceState.vue'
import { api } from '../services/api.js'
import PhotoGallery from '../components/PhotoGallery.vue'
import { clubPhotos } from '../services/photos.js'
import { stories } from '../services/editorial.js'
import { plural } from '../services/format.js'
import { session, loadSession } from '../services/session.js'
import { useResource } from '../services/useResource.js'

const route = useRoute()
const router = useRouter()
const { data, loading, error, refresh } = useResource(
  () => `/clubs/${encodeURIComponent(route.params.slug)}`,
)
const dashboard = useResource(() => (session.user ? '/me/dashboard' : null))
const joined = computed(
  () =>
    dashboard.data.value?.clubs.some(
      (club) => club.slug === data.value?.club.slug,
    ) ?? false,
)
const relatedStory = computed(() =>
  stories.find((story) => story.club === data.value?.club.slug),
)
const feedback = ref('')
const problem = ref('')
const busy = ref(false)

watch(
  () => route.params.slug,
  () => {
    feedback.value = problem.value = ''
  },
)

async function toggleMembership() {
  const club = data.value.club
  const wasJoined = joined.value
  feedback.value = problem.value = ''
  busy.value = true
  try {
    await loadSession()
    if (!session.user) {
      await router.push({ name: 'login', query: { next: route.fullPath } })
      return
    }
    if (!wasJoined && !session.user.emailVerified) {
      await router.push({ name: 'verify', query: { next: route.fullPath } })
      return
    }
    const result = await api(`/clubs/${club.slug}/membership`, {
      method: wasJoined ? 'DELETE' : 'POST',
    })
    if (data.value?.club.slug !== club.slug) return
    data.value.club = result.club
    if (dashboard.data.value) {
      dashboard.data.value.clubs = wasJoined
        ? dashboard.data.value.clubs.filter((item) => item.slug !== club.slug)
        : [...dashboard.data.value.clubs, result.club]
    } else {
      dashboard.refresh()
    }
    feedback.value = wasJoined
      ? `You left ${club.name}.`
      : `You joined ${club.name}.`
  } catch (error) {
    if (data.value?.club.slug === club.slug) problem.value = error.message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="shell detail-page">
    <RouterLink to="/clubs" class="back-link"
      ><ChevronLeft :size="17" /> All clubs</RouterLink
    >
    <ResourceState :loading="loading" :error="error" @retry="refresh">
      <template v-if="data">
        <section class="club-hero">
          <PhotoGallery
            class="club-gallery"
            :key="data.club.slug"
            :photos="clubPhotos(data.club.theme)"
            :label="data.club.name + ' photo gallery'"
            sizes="(max-width: 700px) 100vw, 74vw"
          />
          <div class="club-hero-content">
            <span class="chip" :class="'theme-' + data.club.theme">{{
              data.club.category
            }}</span>
            <h1>{{ data.club.name }}</h1>
            <p>{{ data.club.tagline }}</p>
          </div>
        </section>
        <div class="detail-columns">
          <aside class="detail-side" aria-label="Club membership and contact">
            <section class="detail-panel surface">
              <h2>Membership</h2>
              <div class="info-line">
                <UsersRound :size="20" />{{
                  plural(data.club.members, 'member')
                }}
              </div>
              <div class="info-line">
                <CalendarDays :size="20" />{{
                  plural(data.events.length, 'upcoming event')
                }}
              </div>
              <button
                class="button full-button"
                :class="joined ? 'button-outline' : 'button-primary'"
                type="button"
                :disabled="
                  busy ||
                  dashboard.loading.value ||
                  Boolean(dashboard.error.value)
                "
                @click="toggleMembership"
              >
                <Check v-if="joined" :size="18" /><UserPlus
                  v-else
                  :size="18"
                />{{
                  busy ? 'Updating…' : joined ? 'Leave club' : 'Join this club'
                }}
              </button>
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
                Retry membership check
              </button>
            </section>
            <section class="detail-panel surface">
              <h2>Contact</h2>
              <a
                class="text-link email-link"
                :href="'mailto:' + data.club.email"
                ><Mail :size="18" />{{ data.club.email }}</a
              >
            </section>
          </aside>
          <div class="detail-primary">
            <OfficerList :officers="data.officers" />
            <section class="detail-panel surface">
              <h2>About the club</h2>
              <p class="multiline">{{ data.club.description }}</p>
              <h3>Our objectives</h3>
              <ul class="check-list">
                <li v-for="objective in data.club.objectives" :key="objective">
                  <Check :size="17" />{{ objective }}
                </li>
              </ul>
            </section>
            <RouterLink
              v-if="relatedStory"
              class="journal-inline"
              :to="'/journal/stories/' + relatedStory.slug"
            >
              <span class="eyebrow">From the journal</span
              ><strong>{{ relatedStory.title }}</strong
              ><span class="ruled-link">Read the field guide</span>
            </RouterLink>
            <section class="detail-events">
              <div class="section-heading"><h2>Upcoming club events</h2></div>
              <div v-if="data.events.length" class="event-list">
                <EventRow
                  v-for="event in data.events"
                  :key="event.id"
                  :event="event"
                  :show-image="false"
                />
              </div>
              <EmptyState
                v-else
                title="No upcoming club events"
                description="Check back for new events."
              />
            </section>
          </div>
        </div>
      </template>
    </ResourceState>
  </div>
</template>
