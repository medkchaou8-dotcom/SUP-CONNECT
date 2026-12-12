<script setup>
import { UsersRound } from '@lucide/vue'
import { initials } from '../services/format.js'
import { officerPhoto } from '../services/portraits.js'
defineProps({ officers: Array })
</script>
<template>
  <section v-if="officers?.length" class="officer-list surface">
    <p class="eyebrow"><UsersRound :size="15" />Club committee</p>
    <h2>Meet the leadership</h2>
    <div>
      <article v-for="person in officers" :key="person.id">
        <img
          v-if="person.photoVersion"
          :src="officerPhoto(person)"
          :alt="person.name"
          width="96"
          height="96"
          loading="lazy"
        />
        <span v-else class="avatar" aria-hidden="true">{{
          initials(person.name)
        }}</span>
        <section>
          <small>{{ person.role }}</small>
          <h3>{{ person.name }}</h3>
        </section>
      </article>
    </div>
    <p v-if="officers.some((p) => !p.photoVersion)" class="roster-note">
      The initial roster uses sample names.
    </p>
  </section>
</template>
