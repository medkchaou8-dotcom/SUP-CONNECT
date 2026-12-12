<script setup>
defineProps({ large: Boolean })
</script>
<template>
  <span class="school-brand" :class="{ 'brand-large': large }"
    ><span class="school-plate"
      ><img
        src="/images/supcom-logo.webp"
        width="549"
        height="161"
        alt="SUP’COM" /></span
    ><span class="portal-word">SUP<span>’</span>CONNECT</span></span
  >
</template>
