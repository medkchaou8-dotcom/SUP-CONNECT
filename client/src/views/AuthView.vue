<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Eye, EyeOff } from '@lucide/vue'
import FormFeedback from '../components/FormFeedback.vue'
import { authenticate, session } from '../services/session.js'

const route = useRoute()
const router = useRouter()
const register = computed(() => route.name === 'register')
const form = reactive({ name: '', email: '', password: '', confirm: '' })
const showPassword = ref(false)
const busy = ref(false)
const problem = ref('')

watch(register, () => {
  form.password = form.confirm = problem.value = ''
  showPassword.value = false
})

async function submit(demo) {
  problem.value = ''
  if (register.value && !demo && form.password !== form.confirm) {
    problem.value = 'Passwords must match.'
    return
  }
  busy.value = true
  try {
    const body = demo
      ? { email: `${demo}@supconnect.test`, password: 'CampusDemo2026!' }
      : { name: form.name, email: form.email, password: form.password }
    await authenticate(register.value && !demo ? 'register' : 'login', body)
    if (register.value && !demo) {
      await router.replace({ name: 'verify', query: route.query })
      return
    }
    const next = route.query.next
    await router.replace(
      typeof next === 'string' && /^\/(?![\\/])/.test(next)
        ? next
        : '/dashboard',
    )
  } catch (error) {
    problem.value = error.message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="shell auth-page">
    <div class="auth-layout surface">
      <section class="auth-photo" aria-label="SUP’COM campus">
        <img
          src="/images/campus.webp"
          alt="Main entrance of SUP’COM"
          width="1200"
          height="866"
        />
        <div>
          <p class="eyebrow"><span></span> SUP’COM student life</p>
          <p class="auth-photo-title">Your campus,<br /><em>in focus.</em></p>
          <p>
            Join a club, sign up for events, and keep track of it all in your
            dashboard.
          </p>
        </div>
      </section>
      <div class="auth-content">
        <nav class="auth-switch" aria-label="Account options">
          <RouterLink :to="{ name: 'login', query: route.query }"
            >Log in</RouterLink
          >
          <RouterLink :to="{ name: 'register', query: route.query }"
            >Create account</RouterLink
          >
        </nav>
        <h1>{{ register ? 'Create your account' : 'Welcome back' }}</h1>
        <p>
          {{
            register
              ? 'Get involved in student life at SUP’COM.'
              : 'Log in to your SUP’CONNECT account.'
          }}
        </p>
        <form class="stack-form" @submit.prevent="submit()">
          <label v-if="register" class="field"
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
            ><input
              v-model="form.email"
              type="email"
              autocomplete="email"
              maxlength="254"
              required
          /></label>
          <div class="field">
            <label for="account-password">Password</label>
            <div class="input-icon input-trailing">
              <input
                id="account-password"
                v-model="form.password"
                :type="showPassword ? 'text' : 'password'"
                :autocomplete="register ? 'new-password' : 'current-password'"
                :aria-describedby="register ? 'password-hint' : undefined"
                minlength="8"
                maxlength="128"
                required
              />
              <button
                class="icon-button"
                type="button"
                :aria-label="showPassword ? 'Hide password' : 'Show password'"
                @click="showPassword = !showPassword"
              >
                <EyeOff v-if="showPassword" :size="18" /><Eye
                  v-else
                  :size="18"
                />
              </button>
            </div>
            <small v-if="register" id="password-hint"
              >Use at least eight characters.</small
            >
          </div>
          <label v-if="register" class="field"
            ><span>Confirm password</span
            ><input
              v-model="form.confirm"
              :type="showPassword ? 'text' : 'password'"
              autocomplete="new-password"
              minlength="8"
              maxlength="128"
              required
          /></label>
          <FormFeedback :error="problem" />
          <button
            class="button button-primary full-button"
            type="submit"
            :disabled="busy"
          >
            {{ busy ? 'Please wait…' : register ? 'Create account' : 'Log in' }}
          </button>
        </form>
        <div v-if="session.demoAccounts && !register" class="demo-sign-in">
          <p>Try a demo account</p>
          <div>
            <button
              class="button button-outline button-small"
              type="button"
              :disabled="busy"
              @click="submit('student')"
            >
              Demo student
            </button>
            <button
              class="button button-outline button-small"
              type="button"
              :disabled="busy"
              @click="submit('manager')"
            >
              Demo club manager
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
