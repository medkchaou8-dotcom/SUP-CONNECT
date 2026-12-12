<script setup>
import { onMounted, onBeforeUnmount, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  Bell,
  CheckCheck,
  CalendarDays,
  UsersRound,
  MailCheck,
  Check,
} from '@lucide/vue'
import FormFeedback from '../components/FormFeedback.vue'
import EmptyState from '../components/EmptyState.vue'
import { api } from '../services/api.js'
const router = useRouter(),
  items = ref([]),
  more = ref(false),
  unread = ref(0),
  error = ref(''),
  busy = ref(false),
  loading = ref(true)
const icons = {
  club: UsersRound,
  event: CalendarDays,
  account: MailCheck,
  attendance: Check,
}
let timer,
  alive = true,
  loadingPage = false
async function load(append = false, quiet = false) {
  if (loadingPage) return
  loadingPage = true
  if (!quiet) error.value = ''
  try {
    const before = append ? items.value.at(-1)?.id : null
    const res = await api(
      '/me/notifications' + (before ? '?before=' + before : ''),
    )
    if (!alive) return
    // Keep earlier pages visible when new activity arrives while the inbox is open.
    const lastFresh = res.items.at(-1)?.id
    const keepEarlier =
      quiet && res.more && items.value.some((item) => item.id === lastFresh)
    if (append) items.value.push(...res.items)
    else if (keepEarlier)
      items.value = [
        ...res.items,
        ...items.value.filter((item) => item.id < lastFresh),
      ]
    else items.value = res.items
    unread.value = res.unread
    if (!keepEarlier) more.value = res.more
    error.value = ''
  } catch (e) {
    if (alive) error.value = e.message
  } finally {
    loadingPage = false
    if (alive) loading.value = false
  }
}
async function read(item, open = false) {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    if (!item.readAt) {
      await api('/me/notifications/' + item.id + '/read', { method: 'POST' })
      item.readAt = new Date().toISOString()
      unread.value = Math.max(0, unread.value - 1)
    }
    if (open) await router.push(item.link)
  } catch (e) {
    error.value = e.message
  } finally {
    busy.value = false
  }
}
async function all() {
  busy.value = true
  try {
    await api('/me/notifications/read-all', { method: 'POST' })
    items.value.forEach((i) => (i.readAt ||= new Date().toISOString()))
    unread.value = 0
  } catch (e) {
    error.value = e.message
  } finally {
    busy.value = false
  }
}
function visibleRefresh() {
  if (!document.hidden && !busy.value) load(false, true)
}
onMounted(() => {
  load()
  timer = window.setInterval(visibleRefresh, 20000)
  document.addEventListener('visibilitychange', visibleRefresh)
})
onBeforeUnmount(() => {
  alive = false
  window.clearInterval(timer)
  document.removeEventListener('visibilitychange', visibleRefresh)
})
</script>
<template>
  <div class="dashboard-heading dashboard-heading-action">
    <div>
      <p class="eyebrow"><Bell :size="15" />Student inbox</p>
      <h1>Notifications</h1>
      <p>Memberships, bookings and updates from your clubs.</p>
    </div>
    <button
      v-if="unread"
      :disabled="busy"
      class="button button-outline"
      @click="all"
    >
      <CheckCheck :size="16" />Mark all as read
    </button>
  </div>
  <FormFeedback :error="error" /><button
    v-if="error"
    class="ruled-link"
    @click="load()"
  >
    Retry
  </button>
  <p v-if="loading" role="status">Loading your inbox…</p>
  <ul v-else-if="items.length" class="inbox-list">
    <li
      v-for="item in items"
      :key="item.id"
      :class="{ 'is-unread': !item.readAt }"
    >
      <span class="inbox-icon"
        ><component :is="icons[item.kind] || Bell" :size="20" /></span
      ><button class="inbox-entry" :disabled="busy" @click="read(item, true)">
        <small
          >{{
            new Date(item.createdAt).toLocaleString('en-GB', {
              timeZone: 'Africa/Tunis',
              day: 'numeric',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
            })
          }}
          · {{ item.readAt ? 'Read' : 'Unread' }}</small
        ><strong>{{ item.title }}</strong
        ><span>{{ item.body }}</span></button
      ><button
        v-if="!item.readAt"
        class="text-link"
        :disabled="busy"
        @click="read(item)"
      >
        Mark read
      </button>
    </li>
  </ul>
  <EmptyState
    v-else-if="!error"
    title="Your inbox is up to date"
    description="Join a club or register for an event to receive activity here."
  /><button v-if="more" class="button button-outline" @click="load(true)">
    Earlier notifications
  </button>
</template>
