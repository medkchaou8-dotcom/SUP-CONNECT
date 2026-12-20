<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { Check, Monitor, Moon, Sun } from '@lucide/vue'

const emit = defineEmits(['open'])
const choices = [
  { value: 'system', label: 'System', icon: Monitor },
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
]
const valid = (value) => choices.some((choice) => choice.value === value)
const root = document.documentElement
const preference = ref(
  valid(root.dataset.appearance) ? root.dataset.appearance : 'system',
)
const active = computed(() =>
  choices.find((choice) => choice.value === preference.value),
)
const host = ref(null)
const trigger = ref(null)
const open = ref(false)
const system = window.matchMedia?.('(prefers-color-scheme: dark)')

function apply() {
  const theme =
    preference.value === 'system'
      ? system?.matches
        ? 'dark'
        : 'light'
      : preference.value
  root.dataset.appearance = preference.value
  root.dataset.theme = theme
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', theme === 'light' ? '#f1f5fc' : '#07152f')
}

function choose(value) {
  preference.value = value
  apply()
  try {
    window.localStorage.setItem('supconnect.appearance', value)
  } catch {
    // The selection still applies for this tab when browser storage is unavailable.
  }
}

async function toggle() {
  open.value = !open.value
  if (open.value) {
    emit('open')
    await nextTick()
    host.value?.querySelector('input:checked')?.focus()
  }
}

function closeAndFocus() {
  open.value = false
  trigger.value?.focus()
}

function closeOutside(event) {
  if (!host.value?.contains(event.target)) open.value = false
}

function syncPreference(event) {
  if (event.key !== null && event.key !== 'supconnect.appearance') return
  preference.value = valid(event.newValue) ? event.newValue : 'system'
  apply()
}

onMounted(() => {
  apply()
  system?.addEventListener('change', apply)
  window.addEventListener('storage', syncPreference)
  document.addEventListener('pointerdown', closeOutside)
  document.addEventListener('focusin', closeOutside)
})
onBeforeUnmount(() => {
  system?.removeEventListener('change', apply)
  window.removeEventListener('storage', syncPreference)
  document.removeEventListener('pointerdown', closeOutside)
  document.removeEventListener('focusin', closeOutside)
})
</script>

<template>
  <div ref="host" class="appearance" @keydown.esc.stop="closeAndFocus">
    <button
      ref="trigger"
      class="appearance-trigger icon-button"
      type="button"
      :aria-label="'Appearance, ' + active.label"
      :title="'Appearance · ' + active.label"
      aria-controls="appearance-panel"
      :aria-expanded="open"
      @click="toggle"
    >
      <component :is="active.icon" :size="18" aria-hidden="true" />
    </button>
    <div v-show="open" id="appearance-panel" class="appearance-panel surface">
      <fieldset>
        <legend>Appearance</legend>
        <label
          v-for="choice in choices"
          :key="choice.value"
          class="appearance-option"
        >
          <input
            type="radio"
            name="appearance"
            :value="choice.value"
            :checked="preference === choice.value"
            @change="choose(choice.value)"
          />
          <component :is="choice.icon" :size="16" aria-hidden="true" />
          <span>{{ choice.label }}</span>
          <Check
            v-if="preference === choice.value"
            :size="15"
            aria-hidden="true"
          />
        </label>
      </fieldset>
    </div>
  </div>
</template>

<style scoped>
.appearance {
  position: relative;
  flex: 0 0 auto;
}
.appearance-trigger {
  border: 1px solid var(--line);
  border-radius: 50%;
  height: 38px;
  width: 38px;
}
.appearance-trigger[aria-expanded='true'] {
  background: var(--pale);
  border-color: var(--field-border);
}
.appearance-panel {
  position: absolute;
  z-index: 5;
  top: calc(100% + 10px);
  right: 0;
  width: 170px;
  padding: 9px;
  box-shadow: var(--lift-shadow);
}
.appearance-panel fieldset {
  border: 0;
  padding: 0;
  margin: 0;
}
.appearance-panel legend {
  padding: 3px 8px 7px;
  color: var(--muted);
  font-size: 0.74rem;
  font-weight: 650;
}
.appearance-option {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 39px;
  padding: 0 10px;
  color: var(--heading);
  border-radius: 7px;
  cursor: pointer;
  font-size: 0.86rem;
}
.appearance-option:hover,
.appearance-option:has(:checked) {
  background: var(--pale);
}
.appearance-option:has(:focus-visible) {
  outline: 2px solid var(--focus-ring);
  outline-offset: -2px;
}
.appearance-option input {
  position: absolute;
  opacity: 0;
  width: 1px;
  height: 1px;
}
.appearance-option svg:last-child {
  margin-left: auto;
  color: var(--accent-text);
}
</style>
