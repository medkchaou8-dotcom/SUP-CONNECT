<script setup>
import ActivityPhoto from '../components/ActivityPhoto.vue'
import { computed, inject, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ChevronLeft, Check, Save } from '@lucide/vue'
import TeaserEditor from '../components/TeaserEditor.vue'
import EmptyState from '../components/EmptyState.vue'
import FormFeedback from '../components/FormFeedback.vue'
import ResourceState from '../components/ResourceState.vue'
import { api } from '../services/api.js'
import { clubPhotos, eventPhoto } from '../services/photos.js'
import { imagePath, localDateTime } from '../services/format.js'
import { useResource } from '../services/useResource.js'

const route = useRoute()
const router = useRouter()
const { data: dashboard } = inject('dashboard')
const editing = computed(() => route.name === 'edit-event')
const path = computed(() => `/manage/${encodeURIComponent(route.params.slug)}`)
const { data, loading, error, refresh } = useResource(path)
const event = computed(() =>
  data.value?.events.find((item) => item.slug === route.params.eventSlug),
)
const blank = {
  title: '',
  type: '',
  startsAt: '',
  endsAt: '',
  location: '',
  capacity: '',
  description: '',
  coverId: null,
}
const form = reactive({ ...blank })
const displayedCover = computed(
  () =>
    data.value &&
    eventPhoto({
      theme: data.value.club.theme,
      slug: event.value?.slug,
      coverId: form.coverId,
    }).id,
)
const busy = ref(false)
const problem = ref('')

watch(
  [event, () => route.fullPath],
  ([item]) => {
    problem.value = ''
    Object.assign(
      form,
      item
        ? {
            title: item.title,
            type: item.type,
            startsAt: localDateTime(item.startsAt),
            endsAt: localDateTime(item.endsAt),
            location: item.location,
            capacity: item.capacity,
            description: item.description,
            coverId: item.coverId,
          }
        : blank,
    )
  },
  { immediate: true },
)

async function save() {
  const slug = route.params.slug
  const fullPath = route.fullPath
  const isEdit = editing.value
  const endpoint = isEdit
    ? `${path.value}/events/${event.value.slug}`
    : `${path.value}/events`
  busy.value = true
  problem.value = ''
  try {
    const saved = await api(endpoint, {
      method: isEdit ? 'PATCH' : 'POST',
      body: form,
    })
    dashboard.value.registrations = dashboard.value.registrations.map((item) =>
      item.id === saved.id
        ? { ...saved, registrationStatus: item.registrationStatus }
        : item,
    )
    dashboard.value.savedEvents = dashboard.value.savedEvents.map((item) =>
      item.id === saved.id ? saved : item,
    )
    if (route.fullPath === fullPath)
      await router.push({ name: 'manage', params: { slug } })
  } catch (error) {
    if (route.fullPath === fullPath) problem.value = error.message
  } finally {
    busy.value = false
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
    <h1>{{ editing ? 'Edit event' : 'Create event' }}</h1>
    <p v-if="data">{{ data.club.name }} · All times are in Tunis time.</p>
  </div>
  <ResourceState :loading="loading" :error="error" @retry="refresh">
    <EmptyState
      v-if="editing && data && !event"
      title="Event not found in this club"
    />
    <form
      v-else-if="data"
      class="detail-panel surface stack-form"
      @submit.prevent="save"
    >
      <div class="form-columns">
        <label class="field"
          ><span>Event title</span
          ><input v-model="form.title" minlength="3" maxlength="100" required
        /></label>
        <label class="field"
          ><span>Event type</span
          ><select v-model="form.type" required>
            <option disabled value="">Select a type</option>
            <option v-for="type in data.eventTypes" :key="type">
              {{ type }}
            </option>
          </select></label
        >
      </div>
      <div class="form-columns">
        <label class="field"
          ><span>Starts at</span
          ><input v-model="form.startsAt" type="datetime-local" required
        /></label>
        <label class="field"
          ><span>Ends at</span
          ><input v-model="form.endsAt" type="datetime-local" required
        /></label>
      </div>
      <div class="form-columns">
        <label class="field"
          ><span>Location</span
          ><input
            v-model="form.location"
            minlength="2"
            maxlength="100"
            required
        /></label>
        <label class="field"
          ><span>Capacity</span
          ><input
            v-model.number="form.capacity"
            type="number"
            min="1"
            max="5000"
            required
        /></label>
      </div>
      <label class="field"
        ><span>Description</span
        ><textarea
          v-model="form.description"
          rows="6"
          minlength="10"
          maxlength="2000"
          required
        ></textarea>
      </label>
      <fieldset class="cover-picker">
        <legend>Event cover photo</legend>
        <div class="cover-options">
          <label
            v-for="photo in clubPhotos(data.club.theme)"
            :key="photo.id"
            class="cover-option"
          >
            <input
              type="radio"
              name="event-cover"
              :value="photo.id"
              :checked="displayedCover === photo.id"
              @change="form.coverId = photo.id"
            />
            <ActivityPhoto
              :src="imagePath(photo.id, true)"
              alt=""
              width="126"
              height="72"
              loading="lazy"
            />
            <span>{{ photo.title }}</span>
            <Check
              v-if="displayedCover === photo.id"
              aria-hidden="true"
              :size="17"
            />
          </label>
        </div>
      </fieldset>
      <FormFeedback :error="problem" />
      <div>
        <button class="button button-primary" type="submit" :disabled="busy">
          <Save :size="17" />
          {{ busy ? 'Saving…' : editing ? 'Save event' : 'Publish event' }}
        </button>
      </div>
    </form>
    <TeaserEditor
      v-if="editing && event"
      :key="event.id"
      :event="event"
      :path="path + '/events/' + event.slug"
    />
    <p v-else-if="!editing" class="upload-note">
      After publishing, open Edit to add a video teaser.
    </p>
  </ResourceState>
</template>
