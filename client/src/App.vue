<script setup>
import { onMounted } from 'vue'
import { useRoute } from 'vue-router'
import CampusStage from './components/CampusStage.vue'
import SiteHeader from './components/SiteHeader.vue'
import SiteFooter from './components/SiteFooter.vue'
import { loadSession } from './services/session.js'

const route = useRoute()
onMounted(() => loadSession().catch(() => {}))
</script>

<template>
  <a class="skip-link" href="#main-content">Skip to content</a>
  <CampusStage />
  <SiteHeader />
  <main id="main-content" tabindex="-1">
    <div class="view-frame" :class="'view-' + (route.name || 'page')">
      <RouterView />
    </div>
  </main>
  <SiteFooter v-if="!route.meta.protected" />
</template>
