<script setup>
import { computed, ref, watch } from 'vue'
import { ChevronLeft, ChevronRight } from '@lucide/vue'
import { localDateTime, fullDate, plural } from '../services/format.js'
import EventRow from './EventRow.vue'
const props = defineProps({ events: { type: Array, required: true } })
const today = localDateTime(Date.now()).slice(0, 10)
const month = ref(today.slice(0, 7)),
  selected = ref('')
const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const dateAt = (ym, day = 1) =>
  new Date(ym + '-' + String(day).padStart(2, '0') + 'T12:00:00Z')
const title = computed(() =>
  dateAt(month.value).toLocaleDateString('en-GB', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }),
)
const monthEvents = computed(() =>
  props.events.filter((e) => localDateTime(e.startsAt).startsWith(month.value)),
)
const eventsByDay = computed(() => {
  const groups = new Map()
  for (const event of monthEvents.value) {
    const day = localDateTime(event.startsAt).slice(0, 10)
    if (!groups.has(day)) groups.set(day, [])
    groups.get(day).push(event)
  }
  return groups
})
const days = computed(() => {
  const first = dateAt(month.value),
    offset = (first.getUTCDay() + 6) % 7
  const count = new Date(
    Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0),
  ).getUTCDate()
  return Array.from({ length: Math.ceil((offset + count) / 7) * 7 }, (_, i) => {
    const n = i - offset + 1
    if (n < 1 || n > count) return null
    const key = month.value + '-' + String(n).padStart(2, '0')
    return { n, key, count: eventsByDay.value.get(key)?.length || 0 }
  })
})
const shown = computed(() =>
  selected.value
    ? eventsByDay.value.get(selected.value) || []
    : monthEvents.value,
)
function move(step) {
  const value = dateAt(month.value)
  value.setUTCMonth(value.getUTCMonth() + step)
  month.value = value.toISOString().slice(0, 7)
}
function showThisMonth() {
  month.value = today.slice(0, 7)
  selected.value = ''
}
watch(month, () => {
  selected.value = ''
})
</script>
<template>
  <div class="month-spread">
    <div class="month-box">
      <div class="month-heading">
        <button
          class="icon-button"
          aria-label="Previous month"
          @click="move(-1)"
        >
          <ChevronLeft :size="19" />
        </button>
        <h2 aria-live="polite">{{ title }}</h2>
        <button class="icon-button" aria-label="Next month" @click="move(1)">
          <ChevronRight :size="19" />
        </button>
      </div>
      <div class="month-grid">
        <span v-for="day in weekdays" :key="day" class="day-label">{{
          day
        }}</span><template v-for="(day, i) in days" :key="i"
          ><button
            v-if="day"
            :class="{ 'has-events': day.count, today: day.key === today }"
            :aria-label="
              fullDate(dateAt(month, day.n)) + ', ' + plural(day.count, 'event')
            "
            :aria-pressed="selected === day.key"
            @click="selected = selected === day.key ? '' : day.key"
          >
            {{ day.n }}<i v-if="day.count"></i></button
          ><span v-else></span
        ></template>
      </div>
      <div class="calendar-legend">
        <span><i></i>Event scheduled</span
        ><button class="text-link" @click="showThisMonth">This month</button>
      </div>
    </div>
    <section class="month-agenda">
      <div class="section-heading">
        <h2>
          {{
            selected
              ? fullDate(dateAt(month, Number(selected.slice(-2))))
              : 'This month’s events'
          }}
        </h2>
        <button v-if="selected" class="text-link" @click="selected = ''">
          Show month
        </button>
      </div>
      <div aria-live="polite">
        <EventRow
          v-for="event in shown"
          :key="event.id"
          :event="event"
          :show-image="false"
          show-finished
        />
        <p class="plain-empty" v-if="!shown.length">
          No events match this {{ selected ? 'day' : 'month' }}.
        </p>
      </div>
    </section>
  </div>
</template>
