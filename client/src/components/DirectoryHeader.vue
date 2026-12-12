<script setup>
defineProps({
  title: String,
  description: String,
  kicker: String,
  accent: String,
})
</script>
<template>
  <section class="directory-header">
    <div class="shell directory-header-inner">
      <div>
        <p v-if="kicker" class="eyebrow"><i></i>{{ kicker }}</p>
        <h1>
          {{ title }} <em v-if="accent">{{ accent }}</em>
        </h1>
        <p v-if="description" class="directory-intro">{{ description }}</p>
      </div>
      <div class="directory-extra"><slot /></div>
    </div>
  </section>
</template>
