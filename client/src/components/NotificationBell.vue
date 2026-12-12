<script setup>
import { onMounted, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { Bell } from '@lucide/vue'
import { session } from '../services/session.js'
import { api } from '../services/api.js'
const route = useRoute(),
  unread = ref(0)
let generation = 0,
  timer
async function sync() {
  const id = session.user?.id,
    request = ++generation
  if (!id) {
    unread.value = 0
    return
  }
  if (document.hidden) return
  try {
    const data = await api('/me/notifications/unread')
    if (request === generation && session.user?.id === id)
      unread.value = data.unread
  } catch {
    /* The inbox shows actionable errors when opened. */
  }
}
watch(() => [session.user?.id, route.fullPath], sync, { immediate: true })
onMounted(() => {
  timer = window.setInterval(sync, 20000)
  window.addEventListener('supconnect:activity', sync)
  document.addEventListener('visibilitychange', sync)
})
onBeforeUnmount(() => {
  generation++
  window.clearInterval(timer)
  window.removeEventListener('supconnect:activity', sync)
  document.removeEventListener('visibilitychange', sync)
})
</script>
<template>
  <RouterLink
    to="/dashboard/notifications"
    class="bell-button"
    :aria-label="'Notifications, ' + unread + ' unread'"
    title="Notifications"
    ><Bell :size="19" /><span v-if="unread" class="bell-count">{{
      unread > 99 ? '99+' : unread
    }}</span></RouterLink
  >
</template>
