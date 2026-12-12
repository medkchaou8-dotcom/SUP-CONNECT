<script setup>
import { inject, reactive, ref } from 'vue'
import { Save } from '@lucide/vue'
import PhotoSettings from '../components/PhotoSettings.vue'
import FormFeedback from '../components/FormFeedback.vue'
import { api } from '../services/api.js'
import { session } from '../services/session.js'

const { data } = inject('dashboard')
const form = reactive({
  name: data.value.user.name,
  program: data.value.user.program,
  bio: data.value.user.bio,
})
const busy = ref(false)
const error = ref('')
const success = ref('')

async function save() {
  busy.value = true
  error.value = success.value = ''
  try {
    const { user } = await api('/me/profile', { method: 'PATCH', body: form })
    session.user = data.value.user = user
    Object.assign(form, {
      name: user.name,
      program: user.program,
      bio: user.bio,
    })
    success.value = 'Your profile was saved.'
  } catch (problem) {
    error.value = problem.message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="dashboard-heading">
    <h1>My profile</h1>
    <p>Update your personal information.</p>
  </div>
  <PhotoSettings />
  <div class="profile-verified">
    <strong>Email status</strong>
    <span>{{
      data.user.emailVerified ? 'Verified' : 'Awaiting verification'
    }}</span><RouterLink
      v-if="!data.user.emailVerified"
      class="text-link"
      to="/verify-email"
      >Verify email</RouterLink
    >
  </div>
  <form
    class="detail-panel surface stack-form profile-form"
    @submit.prevent="save"
  >
    <div class="form-columns">
      <label class="field"
        ><span>Full name</span
        ><input
          v-model="form.name"
          autocomplete="name"
          minlength="2"
          maxlength="80"
          required
      /></label>
      <label class="field"
        ><span>Email address</span
        ><input :value="data.user.email" type="email" readonly
      /></label>
    </div>
    <label class="field"
      ><span>Program</span><input v-model="form.program" maxlength="80"
    /></label>
    <label class="field"
      ><span>Bio</span
      ><textarea v-model="form.bio" rows="5" maxlength="400"></textarea>
    </label>
    <FormFeedback :error="error" :success="success" />
    <div>
      <button class="button button-primary" type="submit" :disabled="busy">
        <Save :size="17" /> {{ busy ? 'Saving…' : 'Save profile' }}
      </button>
    </div>
  </form>
</template>
