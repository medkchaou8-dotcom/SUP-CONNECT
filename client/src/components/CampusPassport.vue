<script setup>
import { computed } from 'vue'
import {
  Aperture,
  Cpu,
  Trophy,
  Leaf,
  Palette,
  Lightbulb,
  Stamp,
} from '@lucide/vue'
const props = defineProps({ dashboard: Object })
const entries = [
  ['tech-club', 'Tech', Cpu],
  ['media-club', 'Media', Aperture],
  ['sport-club', 'Sport', Trophy],
  ['green-club', 'Green', Leaf],
  ['art-club', 'Art', Palette],
  ['innovation-club', 'Innovation', Lightbulb],
]
const visited = computed(
  () =>
    new Set(
      props.dashboard.registrations
        .filter((r) => r.registrationStatus === 'attended')
        .map((r) => r.clubSlug),
    ),
)
</script>
<template>
  <section class="passport">
    <div class="passport-heading">
      <div>
        <p class="eyebrow"><Stamp :size="16" />Campus passport</p>
        <h2>Your club stamps</h2>
      </div>
      <strong>{{ visited.size }} / {{ entries.length }}</strong>
    </div>
    <p>A club stamp unlocks when its manager marks you present at an event.</p>
    <div class="stamps">
      <RouterLink
        v-for="[slug, name, icon] in entries"
        :key="slug"
        :to="'/clubs/' + slug"
        :class="{ 'is-earned': visited.has(slug) }"
        :aria-label="
          name +
          ' Club · ' +
          (visited.has(slug) ? 'stamp earned' : 'stamp not yet earned')
        "
        ><component :is="icon" :size="19" /><b>{{ name }}</b
        ><small>{{
          visited.has(slug) ? 'Earned' : 'Explore'
        }}</small></RouterLink
      >
    </div>
  </section>
</template>
