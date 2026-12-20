<script setup>
import ActivityPhoto from '../components/ActivityPhoto.vue'
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { Play, Film, BookOpen } from '@lucide/vue'
import DirectoryHeader from '../components/DirectoryHeader.vue'
import { stories, films, filmPath, duration } from '../services/editorial.js'
import { imagePath } from '../services/format.js'
import { clubPhotos, photoSrcset } from '../services/photos.js'
const route = useRoute()
const filters = [
  { tag: '', label: 'Everything' },
  { tag: 'films', label: 'Short films' },
  { tag: 'stories', label: 'Photo essays' },
]
const filter = computed(() =>
  filters.some((f) => f.tag === route.query.show) ? route.query.show : '',
)
function cover(story) {
  return (
    story.cover ||
    clubPhotos(story.theme).find((p) => p.id === story.gallery[0])
  )
}
</script>
<template>
  <DirectoryHeader
    kicker="From the clubrooms"
    title="Campus"
    accent="journal."
    description="Short films and illustrated field guides from the worlds of student events, robotics and cybersecurity."
  />
  <div class="shell journal-index">
    <nav class="switcher" aria-label="Filter the journal">
      <RouterLink
        v-for="item in filters"
        :key="item.tag"
        :to="{ name: 'journal', query: item.tag ? { show: item.tag } : {} }"
        :class="{ 'is-selected': filter === item.tag }"
        :aria-current="filter === item.tag ? 'true' : undefined"
        >{{ item.label }}</RouterLink
      >
    </nav>
    <section v-if="filter !== 'stories'" class="journal-section">
      <div class="section-heading">
        <div>
          <p class="eyebrow"><Film :size="15" /> Original shorts</p>
          <h2>The screening room</h2>
        </div>
      </div>
      <div class="film-grid">
        <RouterLink
          v-for="film in films"
          :key="film.slug"
          :to="'/journal/films/' + film.slug"
          class="film-card"
          ><div class="film-frame">
            <img
              :src="filmPath(film, 'webp')"
              :alt="film.alt"
              width="1152"
              height="648"
            /><span class="mini-play"
              ><Play :size="17" fill="currentColor" /></span
            ><span class="runtime-label">{{ duration(film.seconds) }}</span>
          </div>
          <div class="film-caption">
            <p class="eyebrow">{{ film.type }}</p>
            <h3>{{ film.title }}</h3>
          </div></RouterLink
        >
      </div>
    </section>
    <section v-if="filter !== 'films'" class="journal-section">
      <div class="section-heading">
        <div>
          <p class="eyebrow"><BookOpen :size="15" /> Field guides</p>
          <h2>Photo essays</h2>
        </div>
      </div>
      <div class="story-grid">
        <RouterLink
          v-for="story in stories"
          :key="story.slug"
          :to="'/journal/stories/' + story.slug"
          class="story-card"
          ><div>
            <ActivityPhoto
              :src="imagePath(cover(story).id)"
              :srcset="photoSrcset(cover(story))"
              sizes="(max-width: 610px) 92vw, 32vw"
              :alt="cover(story).alt"
              :width="cover(story).width"
              :height="cover(story).height"
              loading="lazy"
            />
          </div>
          <p class="eyebrow">{{ story.label }}</p>
          <h3>{{ story.title }}</h3>
          <p>{{ story.deck }}</p></RouterLink
        >
      </div>
    </section>
    <p class="journal-credits">
      The project team supplied the SUP’COM campus photograph. Club scenes are
      AI-generated editorial illustrations.
    </p>
  </div>
</template>
