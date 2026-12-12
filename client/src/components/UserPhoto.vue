<script setup>
import { computed } from 'vue'
import { initials } from '../services/format.js'
const props = defineProps({ user: Object })
const src = computed(() =>
  props.user?.photoVersion ? '/api/me/photo?v=' + props.user.photoVersion : '',
)
</script>
<template>
  <span class="user-photo"
    ><img
      v-if="src"
      :src="src"
      :alt="user.name + ' profile photo'"
      width="110"
      height="110"
    /><span v-else>{{ initials(user?.name || 'Student') }}</span></span
  >
</template>
