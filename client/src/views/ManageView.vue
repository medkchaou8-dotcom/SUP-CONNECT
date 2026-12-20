<script setup>
import { computed, inject, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { Plus, Save, UsersRound } from '@lucide/vue'
import OfficerEditor from '../components/OfficerEditor.vue'
import EmptyState from '../components/EmptyState.vue'
import FormFeedback from '../components/FormFeedback.vue'
import ResourceState from '../components/ResourceState.vue'
import { api } from '../services/api.js'
import {
  fullDate,
  isFinished,
  isUpcoming,
  plural,
  time,
} from '../services/format.js'
import { useResource } from '../services/useResource.js'

const route = useRoute()
const { data: dashboard } = inject('dashboard')
const path = computed(() => `/manage/${encodeURIComponent(route.params.slug)}`)
const { data, loading, error, refresh } = useResource(path)
const form = reactive({
  name: '',
  category: '',
  tagline: '',
  description: '',
  email: '',
  objectives: '',
})
const busy = ref(false)
const formError = ref('')
const formSuccess = ref('')
const confirming = ref('')
const deleting = ref('')
const listError = ref('')
const listSuccess = ref('')

function setForm(club) {
  Object.assign(form, {
    name: club.name,
    category: club.category,
    tagline: club.tagline,
    description: club.description,
    email: club.email,
    objectives: club.objectives.join('\n'),
  })
}

watch(data, (result) => {
  if (result) setForm(result.club)
})
watch(path, () => {
  formError.value =
    formSuccess.value =
    listError.value =
    listSuccess.value =
    confirming.value =
      ''
})

async function saveClub() {
  const url = path.value
  busy.value = true
  formError.value = formSuccess.value = ''
  try {
    const objectives = form.objectives
      .split('\n')
      .map((item) => item.trim())
      .filter(Boolean)
    const club = await api(url, {
      method: 'PATCH',
      body: { ...form, objectives },
    })
    dashboard.value.managedClubs = dashboard.value.managedClubs.map((item) =>
      item.id === club.id ? club : item,
    )
    dashboard.value.clubs = dashboard.value.clubs.map((item) =>
      item.id === club.id ? club : item,
    )
    for (const list of [
      dashboard.value.savedEvents,
      dashboard.value.registrations,
    ]) {
      for (const event of list)
        if (event.clubSlug === club.slug) event.clubName = club.name
    }
    if (path.value !== url) return
    data.value.club = club
    setForm(club)
    formSuccess.value = 'Club information was saved.'
  } catch (problem) {
    if (path.value === url) formError.value = problem.message
  } finally {
    busy.value = false
  }
}

async function deleteEvent(event) {
  const url = path.value
  deleting.value = event.slug
  listError.value = listSuccess.value = ''
  try {
    await api(`${url}/events/${event.slug}`, { method: 'DELETE' })
    dashboard.value.registrations = dashboard.value.registrations.filter(
      (item) => item.id !== event.id,
    )
    dashboard.value.savedEvents = dashboard.value.savedEvents.filter(
      (item) => item.id !== event.id,
    )
    if (path.value !== url) return
    data.value.events = data.value.events.filter((item) => item.id !== event.id)
    confirming.value = ''
    listSuccess.value = `${event.title} was deleted.`
  } catch (problem) {
    if (path.value === url) listError.value = problem.message
  } finally {
    deleting.value = ''
  }
}
</script>

<template>
  <ResourceState :loading="loading" :error="error" @retry="refresh">
    <template v-if="data">
      <div class="dashboard-heading dashboard-heading-action">
        <div>
          <h1>Manage {{ data.club.name }}</h1>
          <p>Update your club, publish events, and track attendance.</p>
        </div>
        <RouterLink
          :to="{ name: 'club', params: { slug: data.club.slug } }"
          class="text-link"
          >View club
        </RouterLink>
      </div>
      <section class="dashboard-section">
        <div class="section-heading">
          <h2>Club events</h2>
          <RouterLink
            :to="{ name: 'create-event', params: { slug: data.club.slug } }"
            class="button button-primary button-small"
            ><Plus :size="18" /> Create event</RouterLink
          >
        </div>
        <FormFeedback :error="listError" :success="listSuccess" />
        <ul v-if="data.events.length" class="plain-list management-event-list">
          <li
            v-for="event in data.events"
            :key="event.id"
            class="surface management-event"
          >
            <div class="management-event-info">
              <RouterLink
                :to="{ name: 'event', params: { slug: event.slug } }"
                class="text-link"
                >{{ event.title }}
              </RouterLink>
              <p>{{ fullDate(event.startsAt) }} · {{ time(event.startsAt) }}</p>
              <p>
                {{ plural(event.capacity - event.available, 'registration') }} ·
                {{
                  isUpcoming(event)
                    ? 'Upcoming'
                    : isFinished(event)
                      ? 'Finished'
                      : 'In progress'
                }}
              </p>
            </div>
            <div class="management-event-actions">
              <RouterLink
                :to="{
                  name: 'participants',
                  params: { slug: data.club.slug, eventSlug: event.slug },
                }"
                class="button button-outline button-small"
                ><UsersRound :size="16" /> Participants</RouterLink
              >
              <RouterLink
                :to="{
                  name: 'edit-event',
                  params: { slug: data.club.slug, eventSlug: event.slug },
                }"
                class="button button-outline button-small"
                >Edit</RouterLink
              >
              <button
                class="button button-danger button-small"
                type="button"
                :aria-label="'Delete ' + event.title"
                :disabled="Boolean(deleting)"
                @click="confirming = event.slug"
              >
                Delete
              </button>
            </div>
            <div v-if="confirming === event.slug" class="delete-confirm">
              <p>Delete this event and its registrations?</p>
              <button
                class="button button-outline button-small"
                type="button"
                :disabled="Boolean(deleting)"
                @click="confirming = ''"
              >
                Keep event
              </button>
              <button
                class="button button-primary button-small"
                type="button"
                :disabled="Boolean(deleting)"
                @click="deleteEvent(event)"
              >
                {{ deleting ? 'Deleting…' : 'Confirm delete' }}
              </button>
            </div>
          </li>
        </ul>
        <EmptyState
          v-else
          title="This club has no events yet"
          description="Create an event to publish it in the campus calendar."
        />
      </section>
      <section class="dashboard-section">
        <div class="section-heading"><h2>Club information</h2></div>
        <form
          class="detail-panel surface stack-form"
          @submit.prevent="saveClub"
        >
          <div class="form-columns">
            <label class="field"
              ><span>Club name</span
              ><input v-model="form.name" minlength="2" maxlength="80" required
            /></label>
            <label class="field"
              ><span>Category</span
              ><select v-model="form.category" required>
                <option v-for="category in data.categories" :key="category">
                  {{ category }}
                </option>
              </select></label
            >
          </div>
          <label class="field"
            ><span>Tagline</span
            ><input
              v-model="form.tagline"
              minlength="5"
              maxlength="120"
              required
          /></label>
          <label class="field"
            ><span>Description</span
            ><textarea
              v-model="form.description"
              rows="4"
              minlength="10"
              maxlength="2000"
              required
            ></textarea>
          </label>
          <label class="field"
            ><span>Objectives</span
            ><textarea
              v-model="form.objectives"
              rows="4"
              maxlength="905"
              required
              aria-describedby="objectives-hint"
            ></textarea
            ><small id="objectives-hint"
              >Enter one objective per line, up to six.</small
            ></label
          >
          <label class="field"
            ><span>Contact email</span
            ><input v-model="form.email" type="email" maxlength="254" required
          /></label>
          <FormFeedback :error="formError" :success="formSuccess" />
          <div>
            <button
              class="button button-primary"
              type="submit"
              :disabled="busy"
            >
              <Save :size="17" />
              {{ busy ? 'Saving…' : 'Save club information' }}
            </button>
          </div>
        </form>
      </section>
      <OfficerEditor
        :key="data.club.id"
        :officers="data.officers"
        :slug="data.club.slug"
        @saved="data.officers = $event"
      />
    </template>
  </ResourceState>
</template>
