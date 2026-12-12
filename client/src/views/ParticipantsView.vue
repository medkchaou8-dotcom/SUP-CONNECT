<script setup>
import { computed, inject, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ChevronLeft } from '@lucide/vue'
import EmptyState from '../components/EmptyState.vue'
import FormFeedback from '../components/FormFeedback.vue'
import ResourceState from '../components/ResourceState.vue'
import { api } from '../services/api.js'
import { initials, plural } from '../services/format.js'
import { useResource } from '../services/useResource.js'

const route = useRoute()
const { data: dashboard } = inject('dashboard')
const path = computed(
  () =>
    `/manage/${encodeURIComponent(route.params.slug)}/events/${encodeURIComponent(route.params.eventSlug)}/participants`,
)
const { data, loading, error, refresh } = useResource(path)
const saving = ref(null)
const problem = ref('')
const success = ref('')
const attended = computed(
  () =>
    data.value?.participants.filter(
      (participant) => participant.status === 'attended',
    ).length ?? 0,
)

watch(path, () => {
  problem.value = success.value = ''
})

async function saveAttendance(person, input) {
  const url = path.value
  saving.value = person.id
  problem.value = success.value = ''
  try {
    const { status } = await api(`${url}/${person.id}`, {
      method: 'PATCH',
      body: { status: input.value },
    })
    if (path.value !== url) return
    person.status = status
    if (person.id === dashboard.value.user.id) {
      const registration = dashboard.value.registrations.find(
        (item) => item.id === data.value.event.id,
      )
      if (registration) registration.registrationStatus = status
    }
    success.value = `Attendance saved for ${person.name}.`
  } catch (error) {
    if (path.value === url) {
      input.value = person.status
      problem.value = error.message
    }
  } finally {
    saving.value = null
  }
}
</script>

<template>
  <RouterLink
    :to="{ name: 'manage', params: { slug: route.params.slug } }"
    class="back-link"
    ><ChevronLeft :size="17" /> Club management</RouterLink
  >
  <div class="dashboard-heading">
    <h1>Participants &amp; attendance</h1>
    <p v-if="data">{{ data.event.title }}</p>
  </div>
  <ResourceState :loading="loading" :error="error" @retry="refresh">
    <template v-if="data">
      <div class="results-bar">
        <p>
          {{ plural(data.participants.length, 'participant') }} ·
          {{ attended }} attended
        </p>
      </div>
      <FormFeedback :error="problem" :success="success" />
      <div v-if="data.participants.length" class="surface participant-panel">
        <table class="participants-table">
          <thead>
            <tr>
              <th scope="col">Participant</th>
              <th scope="col">Attendance</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="person in data.participants" :key="person.id">
              <td>
                <div class="participant-person">
                  <span class="avatar">{{ initials(person.name) }}</span>
                  <span
                    ><strong>{{ person.name }}</strong
                    ><small>{{ person.email }}</small></span
                  >
                </div>
              </td>
              <td>
                <select
                  :value="person.status"
                  :disabled="saving !== null"
                  :aria-label="'Attendance for ' + person.name"
                  @change="saveAttendance(person, $event.target)"
                >
                  <option value="registered">Registered</option>
                  <option value="attended">Attended</option>
                  <option value="absent">Absent</option>
                </select>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <EmptyState
        v-else
        title="No participants yet"
        description="Students will appear here when they register."
      />
    </template>
  </ResourceState>
</template>
