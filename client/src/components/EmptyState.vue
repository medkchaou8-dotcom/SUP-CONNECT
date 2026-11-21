<script setup>
import { Inbox } from '@lucide/vue'
defineProps({ title: String, description: String })
</script>

<template>
  <div class="empty-state surface">
    <span class="empty-icon"><Inbox :size="25" /></span>
    <h3>{{ title }}</h3>
    <p v-if="description">{{ description }}</p>
    <slot />
  </div>
</template>
