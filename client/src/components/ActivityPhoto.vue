<script setup>
import { computed, ref, watch } from 'vue'
import { onlinePhoto } from '../services/photos.js'

const props = defineProps({
  src: { type: String, required: true },
  srcset: String,
  photoWidth: Number,
  alt: { type: String, default: '' },
})

const failed = ref(false)
watch(
  () => props.src,
  () => (failed.value = false),
)
const online = computed(() => onlinePhoto(props.src, props.photoWidth))
const useOnline = computed(() => online.value && !failed.value)
const onlineSrcset = computed(() =>
  props.srcset?.replace(
    /(\/images\/\S+) (\d+)w/g,
    (_, path, width) =>
      `${onlinePhoto(path, Number(width))?.src || path} ${width}w`,
  ),
)
</script>

<template>
  <img
    :src="useOnline ? online.src : src"
    :srcset="useOnline ? onlineSrcset : srcset"
    :alt="useOnline && alt ? online.alt : alt"
    referrerpolicy="no-referrer"
    @error="failed = true"
  />
</template>
