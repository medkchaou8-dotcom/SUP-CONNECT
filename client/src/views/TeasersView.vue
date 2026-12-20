<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { Clapperboard, Play, CalendarDays, MapPin } from '@lucide/vue'
import EventPlayer from '../components/EventPlayer.vue'
import DirectoryHeader from '../components/DirectoryHeader.vue'
import ResourceState from '../components/ResourceState.vue'
import EmptyState from '../components/EmptyState.vue'
import ActivityPhoto from '../components/ActivityPhoto.vue'
import { useResource } from '../services/useResource.js'
import { fullDate, imagePath } from '../services/format.js'
import { eventPhoto } from '../services/photos.js'
const route = useRoute(),
  { data, loading, error, refresh } = useResource('/events')
const items = computed(() => (data.value?.events || []).filter((e) => e.teaser))
const selected = computed(
  () => items.value.find((e) => e.slug === route.query.event) || items.value[0],
)
</script>
<template>
  <DirectoryHeader
    kicker="Event screenings"
    title="The teaser"
    accent="room."
    description="Watch a preview, meet the host and find a place on the guest list."
  />
  <section class="shell directory-content theatre-page">
    <ResourceState :loading="loading" :error="error" @retry="refresh"
      ><div v-if="selected" class="theatre-layout">
        <div class="theatre-screen">
          <EventPlayer :event="selected" />
          <div class="theatre-info">
            <p class="eyebrow">
              <Clapperboard :size="15" />{{ selected.clubName }} ·
              {{ selected.type }}
            </p>
            <h2>{{ selected.title }}</h2>
            <p>{{ selected.description }}</p>
            <div class="theatre-meta">
              <span
                ><CalendarDays :size="15" />{{
                  fullDate(selected.startsAt)
                }}</span
              ><span><MapPin :size="15" />{{ selected.location }}</span>
            </div>
            <RouterLink
              :to="'/events/' + selected.slug"
              class="button button-primary"
              >Event details &amp; registration</RouterLink
            >
          </div>
        </div>
        <nav class="screen-playlist" aria-label="Event teaser playlist">
          <h3>Now showing</h3>
          <RouterLink
            v-for="item in items"
            :key="item.id"
            :to="{ name: 'teasers', query: { event: item.slug } }"
            :aria-current="item.id === selected.id ? 'true' : undefined"
            ><ActivityPhoto
              :src="imagePath(eventPhoto(item).id, true)"
              alt=""
              width="100"
              height="60" /><span
              ><small>{{ item.clubName }}</small
              ><strong>{{ item.title }}</strong></span
            ><Play :size="13"
          /></RouterLink>
        </nav>
      </div>
      <EmptyState
        v-else
        title="No teasers available"
        description="New previews appear here when clubs publish them."
    /></ResourceState>
  </section>
</template>
