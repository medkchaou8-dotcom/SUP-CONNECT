<script setup>
import { inject, ref } from 'vue'
import { ImagePlus } from '@lucide/vue'
import FormFeedback from './FormFeedback.vue'
import { preparePortrait } from '../services/portraits.js'
import UserPhoto from './UserPhoto.vue'
import { api, upload } from '../services/api.js'
import { session } from '../services/session.js'
const { data } = inject('dashboard'),
  busy = ref(false),
  error = ref(''),
  success = ref('')
async function fileChanged(input) {
  const file = input.files?.[0]
  if (!file) return
  error.value = success.value = ''
  busy.value = true
  try {
    const blob = await preparePortrait(file)
    const result = await upload('/me/photo', blob, 'image/jpeg')
    session.user = data.value.user = result.user
    success.value = 'Your profile photo was saved.'
  } catch (e) {
    error.value = e.message
  } finally {
    busy.value = false
    input.value = ''
  }
}
async function remove() {
  busy.value = true
  error.value = success.value = ''
  try {
    const result = await api('/me/photo', { method: 'DELETE' })
    session.user = data.value.user = result.user
    success.value = 'Your uploaded photo was removed.'
  } catch (e) {
    error.value = e.message
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <section class="photo-settings surface">
    <UserPhoto :user="data.user" />
    <div>
      <h2>Profile photo</h2>
      <p>Choose a square portrait for your dashboard and account menu.</p>
      <label class="file-label"
        ><ImagePlus :size="16" />{{ busy ? 'Updating…' : 'Choose photo'
        }}<input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          :disabled="busy"
          @change="fileChanged($event.target)" /></label
      ><button
        v-if="data.user.photoVersion"
        class="text-link"
        :disabled="busy"
        @click="remove"
      >
        Remove uploaded photo
      </button>
    </div>
    <FormFeedback :error="error" :success="success" />
  </section>
</template>
