<script setup>
import { reactive, ref } from 'vue'
import { Send } from '@lucide/vue'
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
    kicker="Student services"
    title="Contact"
    accent="SUP’CONNECT"
    description="Send a question or share feedback about the student portal."
  />
  <div class="shell directory-content contact-layout">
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
    <aside class="contact-note">
      <img
        src="/images/campus-small.webp"
        alt="The entrance to SUP’COM in Tunis"
        width="720"
        height="520"
      />
      <p class="eyebrow">Club enquiries</p>
      <h2>Ask the organizer</h2>
      <p>
        For workshop details, club meetings or an event booking, the club
        profile lists the organizer’s contact address.
      </p>
      <RouterLink class="ruled-link" to="/clubs"
        >Find a club contact</RouterLink
      >
    </aside>
  </div>
</template>
