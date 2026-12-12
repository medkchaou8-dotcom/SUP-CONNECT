<script setup>
import ActivityPhoto from '../components/ActivityPhoto.vue'
import { inject, ref } from 'vue'
import EmptyState from '../components/EmptyState.vue'
import FormFeedback from '../components/FormFeedback.vue'
import { api } from '../services/api.js'
import { imagePath } from '../services/format.js'

const { data } = inject('dashboard')
const busy = ref(null)
const error = ref('')
const success = ref('')

async function leave(club) {
  busy.value = club.slug
  error.value = success.value = ''
  try {
    await api(`/clubs/${club.slug}/membership`, { method: 'DELETE' })
    data.value.clubs = data.value.clubs.filter((item) => item.id !== club.id)
    success.value = `You left ${club.name}.`
  } catch (problem) {
    error.value = problem.message
  } finally {
    busy.value = null
  }
}
</script>

<template>
  <div class="dashboard-heading">
    <h1>My clubs</h1>
    <p>View and manage your club memberships.</p>
  </div>
  <FormFeedback :error="error" :success="success" />
  <ul v-if="data.clubs.length" class="plain-list membership-list">
    <li
      v-for="club in data.clubs"
      :key="club.id"
      class="surface membership-row"
    >
      <ActivityPhoto
        :src="imagePath(club.theme)"
        alt=""
        width="62"
        height="62"
      />
      <div>
        <RouterLink
          :to="{ name: 'club', params: { slug: club.slug } }"
          class="text-link"
          >{{ club.name }}
        </RouterLink>
        <p>{{ club.category }}</p>
      </div>
      <button
        class="button button-outline button-small"
        type="button"
        :disabled="Boolean(busy)"
        :aria-label="'Leave ' + club.name"
        @click="leave(club)"
      >
        {{ busy === club.slug ? 'Leaving…' : 'Leave club' }}
      </button>
    </li>
  </ul>
  <EmptyState
    v-else
    title="You haven’t joined a club yet"
    description="Find a community in the clubs directory."
  >
    <RouterLink to="/clubs" class="button button-primary button-small"
      >Explore clubs
    </RouterLink>
  </EmptyState>
</template>
