<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowUpRight, Menu, X } from '@lucide/vue'
import AppearanceControl from './AppearanceControl.vue'
import { session } from '../services/session.js'
import { initials } from '../services/format.js'

const route = useRoute()
const open = ref(false)
const menuButton = ref(null)
const section = computed(() => route.path.split('/')[1])
const links = [
  { to: '/', text: 'Home', section: '' },
  { to: '/clubs', text: 'Clubs', section: 'clubs' },
  { to: '/events', text: 'Events', section: 'events' },
]
watch(
  () => route.fullPath,
  () => {
    open.value = false
  },
)

function closeMenu() {
  if (!open.value) return
  open.value = false
  menuButton.value?.focus()
}
</script>

<template>
  <header class="site-header" @keydown.esc="closeMenu">
    <div class="shell header-inner">
      <RouterLink
        to="/"
        class="brand"
        aria-label="SUP’CONNECT home"
        @click="open = false"
      >
        <img
          src="/images/supcom-logo.webp"
          alt="SUP’COM"
          width="549"
          height="161"
        />
        <span class="brand-divider"></span>
        <span class="brand-wordmark">SUP’<strong>CONNECT</strong></span>
      </RouterLink>
      <button
        ref="menuButton"
        class="icon-button mobile-toggle"
        type="button"
        :aria-expanded="open"
        aria-controls="header-navigation"
        :aria-label="open ? 'Close navigation' : 'Open navigation'"
        @click="open = !open"
      >
        <X v-if="open" :size="23" /><Menu v-else :size="23" />
      </button>
      <nav
        id="header-navigation"
        class="header-nav"
        :class="{ 'is-open': open }"
        aria-label="Main navigation"
      >
        <div class="nav-links">
          <RouterLink
            v-for="link in links"
            :key="link.to"
            :to="link.to"
            :class="{ 'nav-active': section === link.section }"
            @click="open = false"
            >{{ link.text }}</RouterLink
          >
        </div>
        <div class="nav-actions">
          <RouterLink
            v-if="session.user"
            class="button button-outline button-small"
            to="/dashboard"
            @click="open = false"
          >
            <span class="avatar avatar-small">{{
              initials(session.user.name)
            }}</span>
            Dashboard
          </RouterLink>
          <template v-else>
            <RouterLink class="nav-login" to="/login" @click="open = false"
              >Log in</RouterLink
            >
            <RouterLink
              class="button button-primary button-small"
              to="/register"
              @click="open = false"
              >Create account <ArrowUpRight :size="15"
            /></RouterLink>
          </template>
        </div>
      </nav>
      <AppearanceControl @open="open = false" />
    </div>
  </header>
</template>
