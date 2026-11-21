<script setup>
import { ArrowRight, ArrowUpRight, CalendarDays, UsersRound } from '@lucide/vue'
import PhotoGallery from '../components/PhotoGallery.vue'
import { campusGallery } from '../services/photos.js'
import ClubCard from '../components/ClubCard.vue'
import EmptyState from '../components/EmptyState.vue'
import EventRow from '../components/EventRow.vue'
import ResourceState from '../components/ResourceState.vue'
import { session } from '../services/session.js'
import { useResource } from '../services/useResource.js'

const clubs = useResource('/clubs')
const events = useResource('/events')
</script>

<template>
  <div class="home-page">
    <div class="shell home-top">
      <section class="campus-hero" aria-labelledby="hero-title">
        <PhotoGallery
          class="hero-media"
          :photos="campusGallery"
          label="Campus photo gallery"
          sizes="(max-width: 700px) 100vw, (max-width: 900px) 49vw, (max-width: 1280px) 56vw, 700px"
          home
        />
        <div class="hero-content">
          <p class="eyebrow"><span></span> The SUP’COM student portal</p>
          <h1 id="hero-title">Campus life<br />starts <em>here.</em></h1>
          <p class="hero-description">
            Find a club, see what’s on, and get involved in student life at
            SUP’COM.
          </p>
          <div class="hero-actions">
            <RouterLink to="/clubs" class="button button-primary"
              >Explore clubs <ArrowRight :size="19"
            /></RouterLink>
            <RouterLink to="/events" class="button button-glass"
              ><CalendarDays :size="18" /> View events</RouterLink
            >
          </div>
        </div>
      </section>
      <div class="portal-strip surface">
        <RouterLink to="/clubs" class="portal-item">
          <span class="portal-icon"><UsersRound :size="21" /></span>
          <span
            ><strong>Student clubs</strong
            ><small>{{
              clubs.data.value
                ? clubs.data.value.clubs.length + ' clubs to explore'
                : 'Browse the directory'
            }}</small></span
          >
          <ArrowUpRight :size="16" />
        </RouterLink>
        <RouterLink to="/events" class="portal-item">
          <span class="portal-icon"><CalendarDays :size="21" /></span>
          <span
            ><strong>Campus calendar</strong
            ><small>{{
              events.data.value
                ? events.data.value.events.length + ' upcoming events'
                : 'See what’s coming up'
            }}</small></span
          >
          <ArrowUpRight :size="16" />
        </RouterLink>
        <RouterLink
          :to="session.user ? '/dashboard' : '/register'"
          class="portal-item portal-join"
        >
          <span
            ><strong>{{
              session.user ? 'Your dashboard' : 'Join SUP’CONNECT'
            }}</strong
            ><small>{{
              session.user
                ? 'See your clubs and events'
                : 'Create your student account'
            }}</small></span
          >
          <ArrowUpRight :size="18" />
        </RouterLink>
      </div>
    </div>

    <section class="shell home-section" aria-labelledby="featured-title">
      <div class="section-heading">
        <div>
          <h2 id="featured-title">Explore student clubs</h2>
          <p>Meet the teams behind campus life.</p>
        </div>
        <RouterLink to="/clubs" class="text-link"
          >View all clubs <ArrowRight :size="17"
        /></RouterLink>
      </div>
      <ResourceState
        :loading="clubs.loading.value"
        :error="clubs.error.value"
        @retry="clubs.refresh"
      >
        <div v-if="clubs.data.value" class="club-grid">
          <ClubCard
            v-for="club in clubs.data.value.clubs.slice(0, 3)"
            :key="club.id"
            :club="club"
          />
        </div>
      </ResourceState>
    </section>

    <section class="home-events" aria-labelledby="upcoming-title">
      <div class="shell">
        <div class="section-heading">
          <div>
            <h2 id="upcoming-title">Coming up on campus</h2>
            <p>Workshops, meetups, and competitions hosted by student clubs.</p>
          </div>
          <RouterLink to="/events" class="text-link"
            >View all events <ArrowRight :size="17"
          /></RouterLink>
        </div>
        <ResourceState
          :loading="events.loading.value"
          :error="events.error.value"
          @retry="events.refresh"
        >
          <div v-if="events.data.value?.events.length" class="event-list">
            <EventRow
              v-for="event in events.data.value.events.slice(0, 3)"
              :key="event.id"
              :event="event"
            />
          </div>
          <EmptyState
            v-else
            title="No upcoming events"
            description="Check back for new events from student clubs."
          />
        </ResourceState>
      </div>
    </section>
  </div>
</template>
