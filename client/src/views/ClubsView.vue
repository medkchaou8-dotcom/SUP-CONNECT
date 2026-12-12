<script setup>
import { computed, ref } from 'vue'
import { Search, Compass } from '@lucide/vue'
import ClubCard from '../components/ClubCard.vue'
import DirectoryHeader from '../components/DirectoryHeader.vue'
import EmptyState from '../components/EmptyState.vue'
import ResourceState from '../components/ResourceState.vue'
import { plural } from '../services/format.js'
import { useResource } from '../services/useResource.js'
const { data, loading, error, refresh } = useResource('/clubs')
const search = ref(''),
  category = ref('')
const clubs = computed(() => {
  const term = search.value.trim().toLowerCase()
  return (data.value?.clubs || []).filter(
    (c) =>
      (!category.value || c.category === category.value) &&
      [c.name, c.tagline, c.category].some((v) =>
        v.toLowerCase().includes(term),
      ),
  )
})
function clear() {
  search.value = category.value = ''
}
</script>
<template>
  <DirectoryHeader
    kicker="Student communities"
    title="The club"
    accent="directory."
    description="Find people who like making, playing, building or growing the same things you do."
  >
    <RouterLink to="/clubs/finder" class="button button-outline"
      ><Compass :size="17" />Try the club finder</RouterLink
    ></DirectoryHeader
  >
  <section class="shell directory-content">
    <form class="club-filter" role="search" @submit.prevent>
      <label class="field search-field"
        ><span>Search clubs</span
        ><span class="input-icon"
          ><Search :size="18" /><input
            v-model="search"
            type="search"
            placeholder="Search a club or interest" /></span
      ></label>
      <label class="field"
        ><span>Category</span
        ><select v-model="category">
          <option value="">All categories</option>
          <option v-for="item in data?.categories" :key="item">
            {{ item }}
          </option>
        </select></label
      >
    </form>
    <ResourceState :loading="loading" :error="error" @retry="refresh"
      ><div class="results-bar">
        <p aria-live="polite">{{ plural(clubs.length, 'club') }}</p>
        <button v-if="search || category" class="text-link" @click="clear">
          Clear filters
        </button>
      </div>
      <div v-if="clubs.length" class="club-grid">
        <ClubCard
          v-for="club in clubs"
          :key="club.id"
          :club="club"
          heading-tag="h2"
        />
      </div>
      <EmptyState
        v-else
        title="No clubs match your filters"
        description="Try a different name, interest, or category."
    /></ResourceState>
  </section>
</template>
