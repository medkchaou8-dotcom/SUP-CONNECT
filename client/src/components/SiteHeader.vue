<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { Menu, X, UserRound } from '@lucide/vue'
import NotificationBell from './NotificationBell.vue'
import UserPhoto from './UserPhoto.vue'
import Brand from './Brand.vue'
import AppearanceControl from './AppearanceControl.vue'
import { session } from '../services/session.js'
const route = useRoute()
const open = ref(false)
const menu = ref(null)
const section = computed(() => route.path.split('/')[1])
const links = [
  { to: '/', label: 'Discover', key: '' },
  { to: '/clubs', label: 'Clubs', key: 'clubs' },
  { to: '/events', label: 'Calendar', key: 'events' },
  { to: '/teasers', label: 'Teasers', key: 'teasers' },
  { to: '/journal', label: 'Journal', key: 'journal' },
]
watch(
  () => route.fullPath,
  () => {
    open.value = false
  },
)
function close() {
  if (open.value) {
    open.value = false
    menu.value?.focus()
  }
}
</script>
<template>
  <header class="site-header" @keydown.esc="close">
    <div class="shell masthead">
      <RouterLink
        to="/"
        class="brand-home"
        aria-label="SUP’CONNECT home"
        @click="open = false"
        ><Brand
      /></RouterLink>
      <nav
        id="main-nav"
        class="mast-nav"
        :class="{ 'is-open': open }"
        aria-label="Main navigation"
      >
        <RouterLink
          v-for="link in links"
          :key="link.key"
          :to="link.to"
          :class="{ active: section === link.key }"
          :aria-current="section === link.key ? 'page' : undefined"
          >{{ link.label }}</RouterLink
        >
      </nav>
      <div class="mast-actions">
        <NotificationBell v-if="session.user" />
        <AppearanceControl @open="open = false" />
        <RouterLink
          :to="session.user ? '/dashboard' : '/login'"
          class="mast-account"
          ><UserPhoto v-if="session.user" :user="session.user" /><UserRound
            v-else
            :size="16"
          /><span>{{ session.user ? 'My space' : 'Sign in' }}</span></RouterLink
        >
        <button
          ref="menu"
          class="icon-button mobile-toggle"
          aria-controls="main-nav"
          :aria-expanded="open"
          :aria-label="open ? 'Close navigation' : 'Open navigation'"
          @click="open = !open"
        >
          <X v-if="open" :size="21" /><Menu v-else :size="21" />
        </button>
      </div>
    </div>
  </header>
</template>
