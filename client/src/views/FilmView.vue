<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { Clapperboard, Download, ChevronLeft } from '@lucide/vue'
import { films, filmPath, duration } from '../services/editorial.js'
import NotFoundView from './NotFoundView.vue'
const route = useRoute()
const film = computed(() => films.find((f) => f.slug === route.params.slug))
const other = computed(() => films.find((f) => f !== film.value))
</script>
<template>
  <NotFoundView v-if="!film" />
  <div v-else class="film-view">
    <div class="shell">
      <RouterLink class="back-link" to="/journal?show=films"
        ><ChevronLeft :size="17" />Screening room</RouterLink
      >
      <div class="film-header">
        <div>
          <p class="eyebrow">
            <Clapperboard :size="16" />{{ film.type }} · Photo film
          </p>
          <h1>{{ film.title }}</h1>
        </div>
        <span class="film-time">{{ duration(film.seconds) }}</span>
      </div>
      <video
        :key="film.slug"
        controls
        playsinline
        preload="none"
        :poster="filmPath(film, 'webp')"
        :aria-label="film.title + ' — campus photo film'"
        width="1152"
        height="648"
      >
        <source :src="filmPath(film, 'mp4')" type="video/mp4" />
        <track
          kind="captions"
          srclang="en"
          label="English descriptions"
          :src="filmPath(film, 'vtt')"
        />
        Your browser can download the film below.
      </video>
      <div class="film-notes">
        <div>
          <p class="eyebrow">Programme note</p>
          <h2>About the film</h2>
          <p>{{ film.description }}</p>
          <p class="film-credit">
            {{ film.credit }} Original instrumental score. English captions
            available.
          </p>
          <a class="ruled-link" :href="filmPath(film, 'mp4')" download
            ><Download :size="16" />Download film</a
          >
        </div>
        <RouterLink class="next-film" :to="'/journal/films/' + other.slug"
          ><img
            :src="filmPath(other, 'webp')"
            alt=""
            width="220"
            height="124"
            loading="lazy"
          /><span
            ><small>Watch next</small><strong>{{ other.title }}</strong></span
          ></RouterLink
        >
      </div>
    </div>
  </div>
</template>
