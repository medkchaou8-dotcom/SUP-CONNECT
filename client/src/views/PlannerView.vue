<script setup>
import { computed, inject, ref } from 'vue'
import { Bookmark, Download, X } from '@lucide/vue'
import EventRow from '../components/EventRow.vue'
import EmptyState from '../components/EmptyState.vue'
import FormFeedback from '../components/FormFeedback.vue'
import { api } from '../services/api.js'
import { isUpcoming } from '../services/format.js'
const { data } = inject('dashboard')
const busy = ref(null),
  error = ref(''),
  feedback = ref('')
const booked = computed(
  () =>
    new Map(data.value.registrations.filter(isUpcoming).map((e) => [e.id, e])),
)
const saved = computed(
  () =>
    new Map(data.value.savedEvents.filter(isUpcoming).map((e) => [e.id, e])),
)
const upcoming = computed(() =>
  Array.from(new Map([...saved.value, ...booked.value]).values()).sort((a, b) =>
    a.startsAt.localeCompare(b.startsAt),
  ),
)
const pastBookmarks = computed(() =>
  data.value.savedEvents.filter((event) => !isUpcoming(event)).reverse(),
)
async function remove(event) {
  busy.value = event.id
  error.value = feedback.value = ''
  try {
    await api('/me/planner/' + event.slug, { method: 'DELETE' })
    data.value.savedEvents = data.value.savedEvents.filter(
      (e) => e.id !== event.id,
    )
    feedback.value = 'Bookmark removed.'
  } catch (e) {
    error.value = e.message
  } finally {
    busy.value = null
  }
}
</script>
<template>
  <div class="dashboard-heading dashboard-heading-action">
    <div>
      <p class="eyebrow"><Bookmark :size="16" /> My space</p>
      <h1>My planner</h1>
      <p>Your upcoming registrations and bookmarked events, in date order.</p>
    </div>
    <a
      v-if="upcoming.length"
      class="button button-outline"
      href="/api/me/planner/calendar"
      download="supconnect-planner.ics"
      ><Download :size="17" />Export calendar</a
    >
  </div>
  <FormFeedback :error="error" :success="feedback" />
  <div v-if="upcoming.length" class="planner-list">
    <div v-for="event in upcoming" :key="event.id" class="planner-item">
      <EventRow :event="event" :show-image="false" />
      <div class="planner-state">
        <span>{{
          booked.has(event.id)
            ? 'Your registration'
            : 'Bookmarked · No place reserved'
        }}</span><button
          v-if="saved.has(event.id)"
          class="text-link"
          :disabled="busy !== null"
          :aria-label="'Remove bookmark for ' + event.title"
          @click="remove(event)"
        >
          <X :size="14" />Remove bookmark
        </button>
      </div>
    </div>
  </div>
  <section v-if="pastBookmarks.length" class="dashboard-section">
    <div class="section-heading">
      <h2>Past bookmarks</h2>
    </div>
    <div class="planner-list">
      <div v-for="event in pastBookmarks" :key="event.id" class="planner-item">
        <EventRow :event="event" :show-image="false" />
        <div class="planner-state">
          <button
            class="text-link"
            :disabled="busy !== null"
            :aria-label="'Remove bookmark for ' + event.title"
            @click="remove(event)"
          >
            <X :size="14" />Remove bookmark
          </button>
        </div>
      </div>
    </div>
  </section>
  <EmptyState
    v-if="!upcoming.length && !pastBookmarks.length"
    title="Your planner is ready"
    description="Bookmark an event to consider it later, or register to reserve a place."
    ><RouterLink class="button button-primary" to="/events"
      >Browse events</RouterLink
    ></EmptyState
  >
</template>
