<script setup>
import { computed } from 'vue'
import { eventPhoto } from '../services/photos.js'
import { imagePath } from '../services/format.js'
const props = defineProps({ event: { type: Object, required: true } })
const poster = computed(
  () => props.event.teaser?.poster || imagePath(eventPhoto(props.event).id),
)
</script>
<template>
  <video
    v-if="event.teaser"
    class="event-player"
    :key="event.teaser.src"
    controls
    playsinline
    preload="none"
    :poster="poster"
    width="1152"
    height="648"
    :aria-label="'Video teaser for ' + event.title"
  >
    <source :src="event.teaser.src" type="video/mp4" />
    <track
      v-if="event.teaser.captions"
      kind="captions"
      srclang="en"
      label="English"
      :src="event.teaser.captions"
    />
  </video>
</template>
