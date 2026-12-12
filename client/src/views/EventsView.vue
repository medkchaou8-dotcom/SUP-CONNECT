<script setup>
import { computed, ref } from 'vue'
import { CalendarDays, Search } from '@lucide/vue'
import CalendarMonth from '../components/CalendarMonth.vue'
import DirectoryHeader from '../components/DirectoryHeader.vue'
import EmptyState from '../components/EmptyState.vue'
import EventRow from '../components/EventRow.vue'
import ResourceState from '../components/ResourceState.vue'
import { localDateTime, plural } from '../services/format.js'
import { useResource } from '../services/useResource.js'

const { data, loading, error, refresh } = useResource('/events')
const view = ref('agenda')
const search = ref('')
const club = ref('')
const type = ref('')
const period = ref('')

const events = computed(() => {
  const term = search.value.trim().toLowerCase()
  const now = new Date()
  const month = localDateTime(now).slice(0, 7)
  const weekEnd = now.valueOf() + 7 * 86400000
  return (data.value?.events ?? []).filter((event) => {
    if (club.value && club.value !== event.clubSlug) return false
    if (type.value && type.value !== event.type) return false
    if (period.value === 'week' && Date.parse(event.startsAt) > weekEnd)
      return false
    if (
      period.value === 'month' &&
      !localDateTime(event.startsAt).startsWith(month)
    )
      return false
    return [event.title, event.clubName, event.location].some((value) =>
      value.toLowerCase().includes(term),
    )
  })
})

function clearFilters() {
  search.value = club.value = type.value = period.value = ''
}
</script>

<template>
  <DirectoryHeader
    kicker="The campus programme"
    title="Campus"
    accent="calendar."
    description="Find your next workshop, meetup, or competition at SUP’COM."
  >
    <div class="switcher" aria-label="Calendar view">
      <button
        :class="{ 'is-selected': view === 'agenda' }"
        :aria-pressed="view === 'agenda'"
        @click="view = 'agenda'"
      >
        Agenda
      </button>
      <button
        :class="{ 'is-selected': view === 'month' }"
        :aria-pressed="view === 'month'"
        @click="view = 'month'"
      >
        <CalendarDays :size="15" />Month
      </button>
    </div>
  </DirectoryHeader>
  <div class="shell directory-content">
    <form
      class="filter-panel filter-events surface"
      role="search"
      @submit.prevent
    >
      <label class="field search-field">
        <span>Search events</span>
        <span class="input-icon"
          ><Search :size="19" /><input
            v-model="search"
            type="search"
            placeholder="Event, club, or location"
        /></span>
      </label>
      <label class="field">
        <span>Organizer</span>
        <select v-model="club">
          <option value="">All clubs</option>
          <option v-for="item in data?.clubs" :key="item.id" :value="item.slug">
            {{ item.name }}
          </option>
        </select>
      </label>
      <label class="field">
        <span>Event type</span>
        <select v-model="type">
          <option value="">All types</option>
          <option v-for="item in data?.types" :key="item">{{ item }}</option>
        </select>
      </label>
      <label class="field">
        <span>Date</span>
        <select v-model="period">
          <option value="">All dates</option>
          <option value="week">Next 7 days</option>
          <option value="month">This month</option>
        </select>
      </label>
    </form>
    <ResourceState :loading="loading" :error="error" @retry="refresh">
      <div class="results-bar">
        <p aria-live="polite">{{ plural(events.length, 'event') }}</p>
        <button
          v-if="search || club || type || period"
          class="text-link"
          type="button"
          @click="clearFilters"
        >
          Clear filters
        </button>
      </div>
      <CalendarMonth v-if="view === 'month'" :events="events" />
      <div v-else-if="events.length" class="event-list">
        <EventRow
          v-for="event in events"
          :key="event.id"
          :event="event"
          heading-tag="h2"
        />
      </div>
      <EmptyState
        v-else
        title="No upcoming events match"
        description="Adjust your filters or check back for new events."
      />
    </ResourceState>
  </div>
</template>
