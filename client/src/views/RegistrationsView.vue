<script setup>
import { computed, inject } from 'vue'
import { ArrowRight } from '@lucide/vue'
import EmptyState from '../components/EmptyState.vue'
import EventRow from '../components/EventRow.vue'
import { isUpcoming } from '../services/format.js'

const { data } = inject('dashboard')
const upcoming = computed(() => data.value.registrations.filter(isUpcoming))
const past = computed(() =>
  data.value.registrations.filter((event) => !isUpcoming(event)).reverse(),
)
</script>

<template>
  <div class="dashboard-heading">
    <h1>My registrations</h1>
    <p>See your upcoming events and registration history.</p>
  </div>
  <EmptyState
    v-if="!data.registrations.length"
    title="You haven’t registered for an event yet"
  >
    <RouterLink to="/events" class="button button-primary button-small"
      >Explore events <ArrowRight :size="17"
    /></RouterLink>
  </EmptyState>
  <template v-else>
    <section v-if="upcoming.length" class="dashboard-section">
      <div class="section-heading"><h2>Upcoming events</h2></div>
      <div class="event-list">
        <EventRow
          v-for="event in upcoming"
          :key="event.id"
          :event="event"
          :show-image="false"
        />
      </div>
    </section>
    <section v-if="past.length" class="dashboard-section">
      <div class="section-heading"><h2>Past events</h2></div>
      <div class="event-list">
        <EventRow
          v-for="event in past"
          :key="event.id"
          :event="event"
          :show-image="false"
        />
      </div>
    </section>
  </template>
</template>
