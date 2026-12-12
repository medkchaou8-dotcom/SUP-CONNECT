<script setup>
import { reactive, ref, watch } from 'vue'
import { api, upload } from '../services/api.js'
import { initials } from '../services/format.js'
import { officerPhoto, preparePortrait } from '../services/portraits.js'
import FormFeedback from './FormFeedback.vue'
const props = defineProps({ officers: Array, slug: String })
const emit = defineEmits(['saved'])
const drafts = reactive({}),
  busy = ref(false),
  error = ref(''),
  success = ref('')
watch(
  () => props.officers,
  (list) => {
    for (const p of list || []) drafts[p.id] ??= { name: p.name, role: p.role }
  },
  { immediate: true },
)
const path = (id) => '/manage/' + props.slug + '/officers/' + id
async function save(id) {
  busy.value = true
  error.value = success.value = ''
  try {
    const result = await api(path(id), { method: 'PATCH', body: drafts[id] })
    emit('saved', result.officers)
    success.value = 'Leadership profile updated.'
  } catch (e) {
    error.value = e.message
  } finally {
    busy.value = false
  }
}
async function photo(person, input) {
  const file = input?.files?.[0]
  if (input && !file) return
  busy.value = true
  error.value = success.value = ''
  try {
    const result = input
      ? await upload(
          path(person.id) + '/photo',
          await preparePortrait(file),
          'image/jpeg',
        )
      : await api(path(person.id) + '/photo', { method: 'DELETE' })
    emit('saved', result.officers)
    success.value = 'Portrait updated for ' + person.name + '.'
  } catch (e) {
    error.value = e.message
  } finally {
    busy.value = false
    if (input) input.value = ''
  }
}
</script>
<template>
  <section v-if="officers?.length" class="dashboard-section">
    <div class="section-heading"><h2>Leadership roster</h2></div>
    <div class="officer-edit-list">
      <form
        v-for="p in officers"
        :key="p.id"
        class="officer-edit surface"
        @submit.prevent="save(p.id)"
      >
        <img
          v-if="p.photoVersion"
          :src="officerPhoto(p)"
          :alt="p.name"
          width="52"
          height="52"
        /><span v-else class="avatar" aria-hidden="true">{{
          initials(p.name)
        }}</span
        ><label class="field"
          ><span>Officer name</span
          ><input
            v-model="drafts[p.id].name"
            required
            minlength="2"
            maxlength="80" /></label
        ><label class="field"
          ><span>Role</span
          ><input
            v-model="drafts[p.id].role"
            required
            minlength="2"
            maxlength="60" /></label
        ><button class="button button-outline" :disabled="busy">
          Save officer
        </button>
        <div class="officer-photo-actions">
          <label class="file-label"
            >Change portrait<span class="visually-hidden">
              for {{ p.name }}</span
            ><input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              :disabled="busy"
              @change="photo(p, $event.target)" /></label
          ><button
            v-if="p.photoVersion"
            type="button"
            class="text-link"
            :disabled="busy"
            @click="photo(p)"
          >
            Remove portrait
          </button>
        </div>
      </form>
    </div>
    <FormFeedback :error="error" :success="success" />
  </section>
</template>
