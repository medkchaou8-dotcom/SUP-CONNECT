<script setup>
import { ArrowLeft } from '@lucide/vue'
import EmptyState from '../components/EmptyState.vue'
</script>

<template>
  <div class="shell detail-page">
    <h1 class="page-heading">Page not found</h1>
    <EmptyState
      title="This page could not be found"
      description="Check the address or return to the home page."
    >
      <RouterLink to="/" class="button button-primary"
        ><ArrowLeft :size="18" /> Back to home</RouterLink
      >
    </EmptyState>
  </div>
</template>
