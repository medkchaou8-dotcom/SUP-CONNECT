<script setup>
import { CircleAlert, CircleCheck } from '@lucide/vue'
defineProps({ error: String, success: String })
</script>

<template>
  <p v-if="error" class="feedback feedback-error" role="alert">
    <CircleAlert :size="18" />{{ error }}
  </p>
  <p v-else-if="success" class="feedback feedback-success" role="status">
    <CircleCheck :size="18" />{{ success }}
  </p>
</template>
