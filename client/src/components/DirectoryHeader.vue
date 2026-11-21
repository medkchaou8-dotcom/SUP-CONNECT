<script setup>
defineProps({ title: String, description: String })
</script>

<template>
  <section class="directory-header">
    <div class="shell directory-header-inner">
      <div>
        <h1>{{ title }}</h1>
        <p>{{ description }}</p>
      </div>
      <div class="directory-icon" aria-hidden="true"><slot /></div>
    </div>
  </section>
</template>
