<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { ChevronLeft, BookOpen } from '@lucide/vue'
import { stories } from '../services/editorial.js'
import { clubPhotos } from '../services/photos.js'
import PhotoGallery from '../components/PhotoGallery.vue'
import NotFoundView from './NotFoundView.vue'
const route = useRoute()
const story = computed(() => stories.find((s) => s.slug === route.params.slug))
const photos = computed(() => {
  if (!story.value) return []
  const all = clubPhotos(story.value.theme)
  return [
    story.value.cover,
    ...story.value.gallery.map((id) => all.find((p) => p.id === id)),
  ].filter(Boolean)
})
</script>
<template>
  <NotFoundView v-if="!story" />
  <article v-else class="shell story-view">
    <RouterLink class="back-link" to="/journal?show=stories"
      ><ChevronLeft :size="17" />Photo essays</RouterLink
    >
    <header class="story-title">
      <p class="eyebrow">
        <BookOpen :size="16" />{{ story.label }} · Field guide
      </p>
      <h1>{{ story.title }}</h1>
      <p>{{ story.deck }}</p>
    </header>
    <div class="story-spread">
      <PhotoGallery
        :key="story.slug"
        :photos="photos"
        :label="story.title + ' image gallery'"
        sizes="(max-width: 760px) 92vw, 58vw"
      />
      <div class="story-body">
        <p class="story-lead">{{ story.lead }}</p>
        <section v-for="[title, body] in story.chapters" :key="title">
          <h2>{{ title }}</h2>
          <p>{{ body }}</p>
        </section>
        <RouterLink class="button button-outline" :to="'/clubs/' + story.club"
          >Explore {{ story.clubName }}</RouterLink
        >
      </div>
    </div>
  </article>
</template>
