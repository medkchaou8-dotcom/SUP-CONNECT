<script setup>
import { reactive, ref } from 'vue'
import { Mail, Send } from '@lucide/vue'
import DirectoryHeader from '../components/DirectoryHeader.vue'
import FormFeedback from '../components/FormFeedback.vue'
import { api } from '../services/api.js'

const form = reactive({ name: '', email: '', message: '' })
const busy = ref(false)
const error = ref('')
const success = ref('')

async function submit() {
  busy.value = true
  error.value = success.value = ''
  try {
    const result = await api('/contact', { method: 'POST', body: form })
    success.value = result.message
    form.name = form.email = form.message = ''
  } catch (problem) {
    error.value = problem.message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <DirectoryHeader
    title="Contact SUP’CONNECT"
    description="Send a question or share feedback about the student portal."
    ><Mail :size="54" :stroke-width="1.35"
  /></DirectoryHeader>
  <div class="shell directory-content">
    <form
      class="surface detail-panel stack-form contact-form"
      @submit.prevent="submit"
    >
      <div class="form-columns">
        <label class="field"
          ><span>Name</span
          ><input
            v-model="form.name"
            autocomplete="name"
            minlength="2"
            maxlength="80"
            required
        /></label>
        <label class="field"
          ><span>Email address</span
          ><input
            v-model="form.email"
            type="email"
            autocomplete="email"
            maxlength="254"
            required
        /></label>
      </div>
      <label class="field"
        ><span>Message</span
        ><textarea
          v-model="form.message"
          rows="6"
          minlength="10"
          maxlength="2000"
          required
        ></textarea>
      </label>
      <FormFeedback :error="error" :success="success" />
      <div>
        <button class="button button-primary" type="submit" :disabled="busy">
          {{ busy ? 'Saving…' : 'Send message' }} <Send :size="17" />
        </button>
      </div>
    </form>
  </div>
</template>
