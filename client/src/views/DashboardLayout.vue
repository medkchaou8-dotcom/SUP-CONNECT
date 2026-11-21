<script setup>
import { provide, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  CalendarCheck,
  ChevronRight,
  LayoutDashboard,
  LogOut,
  Settings2,
  UserRound,
  UsersRound,
} from '@lucide/vue'
import FormFeedback from '../components/FormFeedback.vue'
import ResourceState from '../components/ResourceState.vue'
import { initials } from '../services/format.js'
import { session, signOut } from '../services/session.js'
import { useResource } from '../services/useResource.js'

const route = useRoute()
const router = useRouter()
const dashboard = useResource('/me/dashboard')
provide('dashboard', dashboard)

const links = [
  { name: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  { name: 'profile', label: 'My profile', icon: UserRound },
  { name: 'my-clubs', label: 'My clubs', icon: UsersRound },
  { name: 'registrations', label: 'My registrations', icon: CalendarCheck },
]
const signingOut = ref(false)
const problem = ref('')

async function logout() {
  signingOut.value = true
  problem.value = ''
  try {
    await signOut()
    await router.push('/')
  } catch (error) {
    problem.value = error.message
  } finally {
    signingOut.value = false
  }
}
</script>

<template>
  <div class="shell dashboard-layout">
    <aside class="dashboard-sidebar">
      <div v-if="session.user" class="sidebar-person">
        <span class="avatar avatar-large">{{
          initials(session.user.name)
        }}</span>
        <div>
          <strong>{{ session.user.name }}</strong><small>My SUP’CONNECT</small>
        </div>
      </div>
      <nav aria-label="Dashboard navigation" class="sidebar-nav">
        <RouterLink
          v-for="link in links"
          :key="link.name"
          :to="{ name: link.name }"
          :class="{ 'sidebar-active': route.name === link.name }"
        >
          <component :is="link.icon" :size="18" /> {{ link.label }}
        </RouterLink>
        <template v-if="dashboard.data.value?.managedClubs.length">
          <p class="sidebar-label">Managed clubs</p>
          <RouterLink
            v-for="club in dashboard.data.value.managedClubs"
            :key="club.id"
            :to="{ name: 'manage', params: { slug: club.slug } }"
            :class="{ 'sidebar-active': route.params.slug === club.slug }"
          >
            <Settings2 :size="18" /> {{ club.name }}
            <ChevronRight class="sidebar-arrow" :size="15" />
          </RouterLink>
        </template>
      </nav>
      <button
        class="sidebar-signout"
        type="button"
        :disabled="signingOut"
        @click="logout"
      >
        <LogOut :size="18" /> {{ signingOut ? 'Signing out…' : 'Sign out' }}
      </button>
      <FormFeedback :error="problem" />
    </aside>
    <div class="dashboard-main">
      <template v-if="dashboard.data.value">
        <FormFeedback :error="dashboard.error.value" />
        <button
          v-if="dashboard.error.value"
          class="text-link"
          type="button"
          @click="dashboard.refresh"
        >
          Retry dashboard refresh
        </button>
        <RouterView />
      </template>
      <ResourceState
        v-else
        :loading="dashboard.loading.value"
        :error="dashboard.error.value"
        @retry="dashboard.refresh"
      />
    </div>
  </div>
</template>
