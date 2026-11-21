<script setup>
import { CircleAlert, LoaderCircle } from '@lucide/vue'
defineProps({ loading: Boolean, error: String })
defineEmits(['retry'])
</script>

<template>
  <div v-if="error" class="resource-state surface" role="alert">
    <CircleAlert :size="24" />
    <p>{{ error }}</p>
    <button
      class="button button-outline button-small"
      type="button"
      @click="$emit('retry')"
    >
      Try again
    </button>
  </div>
  <div
    v-else-if="loading"
    class="resource-state"
    role="status"
    aria-live="polite"
  >
    <LoaderCircle :size="22" class="spinner" /> Loading…
  </div>
  <slot v-else />
</template>
