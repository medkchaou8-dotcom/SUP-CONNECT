<script setup>
import { computed, ref } from 'vue'
import { Search, UsersRound } from '@lucide/vue'
import ClubCard from '../components/ClubCard.vue'
import DirectoryHeader from '../components/DirectoryHeader.vue'
import EmptyState from '../components/EmptyState.vue'
import ResourceState from '../components/ResourceState.vue'
import { plural } from '../services/format.js'
import { useResource } from '../services/useResource.js'

const { data, loading, error, refresh } = useResource('/clubs')
const search = ref('')
const category = ref('')
const clubs = computed(() => {
  const term = search.value.trim().toLowerCase()
  return (data.value?.clubs ?? []).filter(
    (club) =>
      (!category.value || club.category === category.value) &&
      [club.name, club.category, club.tagline].some((value) =>
        value.toLowerCase().includes(term),
      ),
  )
})

function clearFilters() {
  search.value = ''
  category.value = ''
}
</script>

<template>
  <DirectoryHeader
    title="Clubs directory"
    description="Explore the student communities that make SUP’COM yours."
  >
    <UsersRound :size="55" :stroke-width="1.35" />
  </DirectoryHeader>
  <div class="shell directory-content">
    <form class="filter-panel surface" role="search" @submit.prevent>
      <label class="field search-field">
        <span>Search clubs</span>
        <span class="input-icon"
          ><Search :size="19" /><input
            v-model="search"
            type="search"
            placeholder="Club name or interest"
        /></span>
      </label>
      <label class="field">
        <span>Category</span>
        <select v-model="category">
          <option value="">All categories</option>
          <option v-for="item in data?.categories" :key="item">
            {{ item }}
          </option>
        </select>
      </label>
    </form>
    <ResourceState :loading="loading" :error="error" @retry="refresh">
      <div class="results-bar">
        <p aria-live="polite">{{ plural(clubs.length, 'club') }}</p>
        <button
          v-if="search || category"
          class="text-link"
          type="button"
          @click="clearFilters"
        >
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
      />
    </ResourceState>
  </div>
</template>
