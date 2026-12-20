<script setup>
import ActivityPhoto from '../components/ActivityPhoto.vue'
import { computed } from 'vue'
import { Play, Compass, MapPin, Radio, Clapperboard } from '@lucide/vue'
import ClubCard from '../components/ClubCard.vue'
import PhotoGallery from '../components/PhotoGallery.vue'
import ResourceState from '../components/ResourceState.vue'
import { coverPhoto } from '../services/editorial.js'
import { campusGallery, eventPhoto } from '../services/photos.js'
import { useResource } from '../services/useResource.js'
import { dateParts, imagePath, time } from '../services/format.js'
const clubs = useResource('/clubs'),
  events = useResource('/events')
const featured = computed(() =>
  ['tech', 'media', 'sport']
    .map((t) => clubs.data.value?.clubs.find((c) => c.theme === t))
    .filter(Boolean),
)
const upcoming = computed(
  () =>
    events.data.value?.events
      .filter((event) => new Date(event.startsAt) > new Date())
      .sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt))
      .slice(0, 3) || [],
)
const next = computed(() => upcoming.value[0])
const shots = [coverPhoto, campusGallery[0], campusGallery[3], campusGallery[1]]
</script>
<template>
  <div class="signal-home">
    <section class="hero-shell" aria-labelledby="signal-heading">
      <div class="shell hero-inner">
        <div class="hero-copy">
          <p class="signal-kicker">
            <span class="signal-bars" aria-hidden="true"
              ><i></i><i></i><i></i><i></i
            ></span>
            SUP’COM · Student life
          </p>
          <h1 id="signal-heading">
            Campus <br /><em>in motion<span>.</span></em>
          </h1>
          <p class="hero-description">
            Discover the clubs, people and events shaping life at SUP’COM in
            Tunis.
          </p>
          <div class="hero-actions">
            <RouterLink to="/clubs" class="button signal-primary"
              ><Compass :size="18" />Explore clubs</RouterLink
            ><RouterLink to="/teasers" class="button signal-glass"
              ><Play :size="16" fill="currentColor" />Watch teasers</RouterLink
            >
          </div>
        </div>
        <div class="scene-pin" aria-hidden="true">
          <i></i>SUP’COM campus · Tunis
        </div>
      </div>
    </section>
    <div class="home-paper">
      <div class="broadcast-bar">
        <div class="shell">
          <span class="broadcast-label"><Radio :size="17" />Up next</span
          ><template v-if="next"
            ><b>{{ next.title }}</b
            ><span class="broadcast-when"
              >{{ dateParts(next.startsAt).day }}
              {{ dateParts(next.startsAt).month }} ·
              {{ time(next.startsAt) }}</span
            ></template
          ><RouterLink :to="next ? '/events/' + next.slug : '/events'"
            >View event calendar</RouterLink
          >
        </div>
      </div>
      <section class="shell programme-section">
        <div class="section-heading">
          <div>
            <p class="eyebrow"><i></i>Campus calendar</p>
            <h2>Coming up<span class="signal-period">.</span></h2>
          </div>
          <RouterLink class="ruled-link" to="/events">All events</RouterLink>
        </div>
        <ResourceState
          :loading="events.loading.value"
          :error="events.error.value"
          @retry="events.refresh"
          ><div v-if="upcoming.length" class="programme-grid">
            <article
              v-for="event in upcoming"
              :key="event.id"
              class="programme-card"
            >
              <RouterLink
                class="programme-pic"
                :to="
                  event.teaser
                    ? { name: 'teasers', query: { event: event.slug } }
                    : '/events/' + event.slug
                "
                :aria-label="
                  (event.teaser ? 'Watch teaser for ' : 'Open ') + event.title
                "
                ><ActivityPhoto
                  :src="imagePath(eventPhoto(event).id)"
                  alt=""
                  loading="lazy"
                  width="640"
                  height="360" /><span
                  v-if="event.teaser"
                  class="programme-play"
                  ><Play :size="16" fill="currentColor" /></span
              ></RouterLink>
              <div class="programme-meta">
                <time :datetime="event.startsAt"
                  >{{ dateParts(event.startsAt).day }}
                  {{ dateParts(event.startsAt).month }}</time
                ><span>{{ event.type }}</span>
              </div>
              <h3>
                <RouterLink :to="'/events/' + event.slug">{{
                  event.title
                }}</RouterLink>
              </h3>
              <p>
                <MapPin :size="14" />{{ event.location }} · {{ event.clubName }}
              </p>
            </article>
          </div>
          <p v-else class="plain-empty">
            The next programme will appear here when a club publishes an event.
          </p></ResourceState
        >
      </section>
      <section class="club-wave">
        <div class="shell">
          <div class="section-heading">
            <div>
              <p class="eyebrow"><i></i>Student communities</p>
              <h2>Find your club<span class="signal-period">.</span></h2>
            </div>
            <RouterLink class="ruled-link" to="/clubs"
              >Full directory</RouterLink
            >
          </div>
          <ResourceState
            :loading="clubs.loading.value"
            :error="clubs.error.value"
            @retry="clubs.refresh"
            ><div class="club-grid">
              <ClubCard
                v-for="club in featured"
                :club="club"
                :key="club.id"
              /></div></ResourceState
          ><RouterLink
            class="button button-primary finder-home"
            to="/clubs/finder"
            ><Compass :size="17" />Find my club</RouterLink
          >
        </div>
      </section>
      <section class="shell gallery-feature">
        <div>
          <p class="eyebrow"><Clapperboard :size="16" />Campus gallery</p>
          <h2>Inside SUP’COM<span class="signal-period">.</span></h2>
          <p>
            Browse the original campus photograph and the club photo series.
            Open the contact sheet for a closer look.
          </p>
          <RouterLink to="/journal" class="ruled-link"
            >Visit the journal</RouterLink
          >
        </div>
        <PhotoGallery
          :photos="shots"
          home
          label="Campus photo journal"
          sizes="(max-width:760px) 92vw, 53vw"
        />
      </section>
    </div>
  </div>
</template>
