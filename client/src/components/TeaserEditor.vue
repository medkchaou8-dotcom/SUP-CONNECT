<script setup>
import { ref } from 'vue'
import { Clapperboard } from '@lucide/vue'
import { upload, api } from '../services/api.js'
import FormFeedback from './FormFeedback.vue'
const props = defineProps({ path: String, event: Object })
const hasUpload = ref(Boolean(props.event.teaser?.src.startsWith('/api/')))
const busy = ref(false),
  success = ref(''),
  error = ref('')
async function send(input) {
  const file = input.files?.[0]
  if (!file) return
  success.value = error.value = ''
  if (file.size > 20 * 1024 * 1024) {
    error.value = 'Select an MP4 under 20 MB.'
    input.value = ''
    return
  }
  busy.value = true
  try {
    await upload(props.path + '/teaser', file, 'video/mp4')
    hasUpload.value = true
    success.value = 'The new teaser is ready to watch.'
  } catch (e) {
    error.value = e.message
  } finally {
    input.value = ''
    busy.value = false
  }
}
async function remove() {
  busy.value = true
  success.value = error.value = ''
  try {
    await api(props.path + '/teaser', { method: 'DELETE' })
    hasUpload.value = false
    success.value = 'Uploaded teaser removed.'
  } catch (e) {
    error.value = e.message
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <section class="surface teaser-editor">
    <p class="eyebrow"><Clapperboard :size="15" />Event media</p>
    <h2>Video teaser</h2>
    <p>
      Upload an H.264 MP4 under 20 MB. It will play on this event page and in
      the teaser room.
    </p>
    <label class="file-label"
      >Choose MP4<input
        type="file"
        accept="video/mp4,.mp4"
        :disabled="busy"
        @change="send($event.target)" /></label
    ><button
      v-if="hasUpload"
      class="text-link"
      :disabled="busy"
      @click="remove"
    >
      Remove uploaded teaser</button
    ><span v-if="busy" role="status">Saving video…</span
    ><FormFeedback :error="error" :success="success" />
  </section>
</template>
