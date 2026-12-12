<script setup>
import ActivityPhoto from '../components/ActivityPhoto.vue'
import { computed, inject } from 'vue'
import { CalendarCheck, CalendarDays, Settings2, UsersRound } from '@lucide/vue'
import CampusPassport from '../components/CampusPassport.vue'
import UserPhoto from '../components/UserPhoto.vue'
import EmptyState from '../components/EmptyState.vue'
import EventRow from '../components/EventRow.vue'
import { imagePath, isUpcoming } from '../services/format.js'

const { data } = inject('dashboard')
const upcoming = computed(() => data.value.registrations.filter(isUpcoming))
</script>

<template>
  <div class="dashboard-heading">
    <p class="eyebrow"><i></i>My space</p>
    <div class="dashboard-identity">
      <UserPhoto :user="data.user" />
      <h1>My dashboard</h1>
    </div>
    <p>Welcome back, {{ data.user.name.split(/\s+/)[0] }}.</p>
  </div>
  <div class="dashboard-stats">
    <RouterLink to="/dashboard/clubs" class="surface stat-card">
      <span class="portal-icon"><UsersRound :size="22" /></span>
      <strong>{{ data.clubs.length }}</strong><span>My clubs</span>
    </RouterLink>
    <RouterLink to="/dashboard/registrations" class="surface stat-card">
      <span class="portal-icon"><CalendarCheck :size="22" /></span>
      <strong>{{ data.registrations.length }}</strong><span>Registrations</span>
    </RouterLink>
    <RouterLink to="/dashboard/planner" class="surface stat-card">
      <span class="portal-icon"><CalendarDays :size="22" /></span>
      <strong>{{
        new Set(
          [...data.savedEvents.filter(isUpcoming), ...upcoming].map(
            (e) => e.id,
          ),
        ).size
      }}</strong><span>Events in my planner</span>
    </RouterLink>
  </div>
  <section v-if="data.managedClubs.length" class="dashboard-section">
    <div class="section-heading"><h2>Managed clubs</h2></div>
    <div class="surface management-links">
      <RouterLink
        v-for="club in data.managedClubs"
        :key="club.id"
        :to="{ name: 'manage', params: { slug: club.slug } }"
        class="management-link"
      >
        <span class="portal-icon"><Settings2 :size="20" /></span>
        <span
          ><strong>{{ club.name }}</strong
          ><small
            >Edit club information, publish events, and track attendance.</small
          ></span
        >
      </RouterLink>
    </div>
  </section>
  <section class="dashboard-section">
    <div class="section-heading">
      <h2>My clubs</h2>
      <RouterLink to="/dashboard/clubs" class="text-link"
        >Manage memberships
      </RouterLink>
    </div>
    <div v-if="data.clubs.length" class="surface management-links">
      <RouterLink
        v-for="club in data.clubs.slice(0, 3)"
        :key="club.id"
        :to="{ name: 'club', params: { slug: club.slug } }"
        class="management-link"
      >
        <ActivityPhoto
          :src="imagePath(club.theme)"
          alt=""
          width="52"
          height="52"
        />
        <span
          ><strong>{{ club.name }}</strong
          ><small>{{ club.category }}</small></span
        >
      </RouterLink>
    </div>
    <EmptyState v-else title="You haven’t joined a club yet"
      ><RouterLink to="/clubs" class="button button-outline button-small"
        >Explore clubs
      </RouterLink></EmptyState
    >
  </section>
  <section class="dashboard-section">
    <div class="section-heading">
      <h2>Upcoming registered events</h2>
      <RouterLink to="/dashboard/registrations" class="text-link"
        >All registrations
      </RouterLink>
    </div>
    <div v-if="upcoming.length" class="event-list">
      <EventRow
        v-for="event in upcoming.slice(0, 3)"
        :key="event.id"
        :event="event"
        :show-image="false"
      />
    </div>
    <EmptyState v-else title="You have no upcoming registrations"
      ><RouterLink to="/events" class="button button-outline button-small"
        >Explore events
      </RouterLink></EmptyState
    >
  </section>
  <CampusPassport :dashboard="data" />
</template>
