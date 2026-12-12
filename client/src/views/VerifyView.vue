<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { MailCheck, ShieldCheck, Send } from '@lucide/vue'
import FormFeedback from '../components/FormFeedback.vue'
import { api } from '../services/api.js'
import { loadSession, session } from '../services/session.js'
const route = useRoute(),
  router = useRouter(),
  done = ref(false),
  busy = ref(false),
  error = ref(''),
  success = ref('')
const token = computed(() =>
  new URLSearchParams(route.hash.slice(1)).get('token'),
)
const back = computed(() =>
  typeof route.query.next === 'string' && /^\/(?![\\/])/.test(route.query.next)
    ? route.query.next
    : '/dashboard',
)
onMounted(() => loadSession().catch((e) => (error.value = e.message)))
async function confirm() {
  busy.value = true
  error.value = success.value = ''
  try {
    await api('/auth/verification/confirm', {
      method: 'POST',
      body: { token: token.value },
    })
    const current = await api('/auth/session')
    Object.assign(session, current, { ready: true })
    done.value = true
    await router.replace({ name: 'verify', query: route.query })
  } catch (e) {
    error.value = e.message
  } finally {
    busy.value = false
  }
}
async function resend() {
  busy.value = true
  error.value = success.value = ''
  try {
    const res = await api('/auth/verification/resend', { method: 'POST' })
    success.value =
      res.delivery === 'local'
        ? 'A fresh link is in the local demo mailbox.'
        : 'Check your email for the new link.'
    session.delivery = res.delivery
  } catch (e) {
    error.value = e.message
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <div class="shell verify-shell">
    <section class="verify-card">
      <div class="verify-icon">
        <ShieldCheck
          v-if="done || (session.user?.emailVerified && !token)"
          :size="32"
        /><MailCheck v-else :size="32" />
      </div>
      <p class="eyebrow">Account verification</p>
      <template v-if="token"
        ><h1>Confirm your email</h1>
        <p>Select the button to confirm that this address belongs to you.</p>
        <button class="button button-primary" :disabled="busy" @click="confirm">
          {{ busy ? 'Verifying…' : 'Verify email' }}
        </button></template
      >
      <template v-else-if="done || session.user?.emailVerified"
        ><h1>Email confirmed</h1>
        <p>
          The email address on this link has been confirmed. Use the verified
          account to join clubs and reserve a place at events.
        </p>
        <RouterLink
          class="button button-primary"
          :to="session.user ? back : '/login'"
          >{{ session.user ? 'Continue' : 'Sign in' }}</RouterLink
        ></template
      >
      <template v-else-if="session.user"
        ><h1>Check your email</h1>
        <p v-if="session.delivery === 'failed'">
          Your account is ready. We couldn't send the verification email.
          Request a new link below.
        </p>
        <div v-else-if="session.mailMode === 'local'" class="local-mail-tip">
          <strong>Local demo mailbox</strong>
          <p>
            This site is in demo mode. Ask the site operator to enable inbox
            delivery.
          </p>
        </div>
        <p v-else>
          Open the verification email for
          <strong>{{ session.user.email }}</strong>. If it doesn't arrive, check
          Spam or Junk. Each link is valid for 30 minutes.
        </p>
        <button class="button button-primary" :disabled="busy" @click="resend">
          <Send :size="16" />{{
            busy ? 'Requesting…' : 'Resend verification email'
          }}</button
        ><RouterLink class="text-link" to="/dashboard"
          >Open my dashboard</RouterLink
        ></template
      >
      <template v-else
        ><h1>Verify your email</h1>
        <p>
          Open the link in your verification email, or sign in to request a new
          one.
        </p>
        <RouterLink to="/login?next=/verify-email" class="button button-primary"
          >Sign in</RouterLink
        ></template
      ><FormFeedback :error="error" :success="success" /><RouterLink
        v-if="error && token"
        class="ruled-link"
        to="/verify-email"
        >Request another link</RouterLink
      >
    </section>
  </div>
</template>
