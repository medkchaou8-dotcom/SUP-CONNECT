<script setup>
import ActivityPhoto from './ActivityPhoto.vue'
import { computed } from 'vue'
import { MapPin } from '@lucide/vue'
import { eventPhoto } from '../services/photos.js'
import { dateParts, time, imagePath } from '../services/format.js'
const props = defineProps({
  event: { type: Object, required: true },
  showImage: { type: Boolean, default: true },
  headingTag: { type: String, default: 'h3' },
})
const date = computed(() => dateParts(props.event.startsAt))
const status = computed(
  () =>
    ({ registered: 'Registered', attended: 'Attended', absent: 'Absent' })[
      props.event.registrationStatus
    ],
)
</script>
<template>
  <RouterLink
    :to="'/events/' + event.slug"
    class="event-row"
    :class="{ 'event-compact': !showImage }"
  >
    <time class="event-date" :datetime="event.startsAt"
      ><span>{{ date.month }}</span
      ><strong>{{ date.day }}</strong></time
    >
    <ActivityPhoto
      v-if="showImage"
      :src="imagePath(eventPhoto(event).id, true)"
      alt=""
      class="event-row-image"
      width="126"
      height="84"
      loading="lazy"
    />
    <div class="event-row-content">
      <p class="event-organizer">
        {{ event.clubName }} <span> / </span> {{ event.type }}
      </p>
      <component :is="headingTag">{{ event.title }}</component>
      <div class="event-meta">
        <span>{{ time(event.startsAt) }}</span><span
          ><MapPin :size="14" />{{ event.location }}</span
        >
      </div>
    </div>
    <span class="row-end" :class="{ 'chip chip-success': status }">{{
      status || 'Details'
    }}</span>
  </RouterLink>
</template>
