<script setup>
import ActivityPhoto from './ActivityPhoto.vue'
import { computed } from 'vue'
import { UsersRound } from '@lucide/vue'
import { clubPhotos, photoSrcset } from '../services/photos.js'
import { imagePath, plural } from '../services/format.js'
const props = defineProps({
  club: { type: Object, required: true },
  headingTag: { type: String, default: 'h3' },
})
const cover = computed(() => {
  const photos = clubPhotos(props.club.theme)
  return photos[props.club.theme === 'tech' ? 2 : 1] || photos[0]
})
</script>
<template>
  <RouterLink
    class="club-card"
    :class="'theme-' + club.theme"
    :to="'/clubs/' + club.slug"
  >
    <div class="club-card-image">
      <ActivityPhoto
        :src="imagePath(cover.id)"
        :srcset="photoSrcset(cover)"
        sizes="(max-width: 610px) 92vw, (max-width: 940px) 44vw, 31vw"
        :alt="cover.alt"
        :width="cover.width"
        :height="cover.height"
        loading="lazy"
      />
      <span class="category-tag"><i></i>{{ club.category }}</span>
    </div>
    <div class="club-card-content">
      <component :is="headingTag">{{ club.name }}</component>
      <p>{{ club.tagline }}</p>
      <div class="card-foot">
        <span>Club profile</span
        ><span
          ><UsersRound :size="14" />{{ plural(club.members, 'member') }}</span
        >
      </div>
    </div>
  </RouterLink>
</template>
