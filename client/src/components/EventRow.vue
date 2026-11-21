<script setup>
import { computed } from 'vue'
import { ArrowUpRight, Clock3, MapPin } from '@lucide/vue'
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
    :to="{ name: 'event', params: { slug: event.slug } }"
    class="event-row surface"
    :class="{ 'event-compact': !showImage }"
  >
    <time class="event-date" :datetime="event.startsAt"
      ><span>{{ date.month }}</span
      ><strong>{{ date.day }}</strong></time
    >
    <img
      v-if="showImage"
      class="event-row-image"
      :src="imagePath(eventPhoto(event).id, true)"
      alt=""
      width="132"
      height="82"
      loading="lazy"
    />
    <div class="event-row-content">
      <p class="event-organizer">{{ event.clubName }}</p>
      <component :is="headingTag">{{ event.title }}</component>
      <div class="event-meta">
        <span><Clock3 :size="14" />{{ time(event.startsAt) }}</span>
        <span><MapPin :size="14" />{{ event.location }}</span>
      </div>
    </div>
    <span
      v-if="status"
      class="chip"
      :class="event.registrationStatus === 'absent' ? '' : 'chip-success'"
      >{{ status }}</span
    >
    <span v-else class="chip event-type" :class="'theme-' + event.theme">{{
      event.type
    }}</span>
    <span class="card-arrow" aria-hidden="true"
      ><ArrowUpRight :size="19"
    /></span>
  </RouterLink>
</template>
