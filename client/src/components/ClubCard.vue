<script setup>
import { ArrowUpRight } from '@lucide/vue'
import { imagePath } from '../services/format.js'

defineProps({
  club: { type: Object, required: true },
  headingTag: { type: String, default: 'h3' },
})
</script>

<template>
  <RouterLink
    class="club-card surface"
    :to="{ name: 'club', params: { slug: club.slug } }"
  >
    <div class="club-card-image" :class="'theme-' + club.theme">
      <img
        :src="imagePath(club.theme)"
        :srcset="
          imagePath(club.theme, true) +
          ' 252w, ' +
          imagePath(club.theme) +
          ' 504w'
        "
        sizes="(max-width: 440px) 100vw, (max-width: 700px) 48vw, 33vw"
        alt=""
        width="504"
        height="504"
        loading="lazy"
      />
    </div>
    <div class="club-card-content">
      <div>
        <span class="chip" :class="'theme-' + club.theme">{{
          club.category
        }}</span>
        <component :is="headingTag">{{ club.name }}</component>
        <p>{{ club.tagline }}</p>
      </div>
      <span class="card-arrow" aria-hidden="true"
        ><ArrowUpRight :size="19"
      /></span>
    </div>
  </RouterLink>
</template>
