<script setup>
import ActivityPhoto from './ActivityPhoto.vue'
import { computed, onMounted, onBeforeUnmount, ref } from 'vue'
import { useRoute } from 'vue-router'
import { sceneFor } from '../services/scenes.js'
import { imagePath } from '../services/format.js'
const route = useRoute(),
  stage = ref(null)
const scene = computed(() => sceneFor(route))
let frame = 0
function move(e) {
  if (
    frame ||
    !stage.value ||
    !window.matchMedia?.(
      '(hover:hover) and (prefers-reduced-motion:no-preference)',
    ).matches
  )
    return
  const x = (e.clientX / window.innerWidth - 0.5) * 9,
    y = (e.clientY / window.innerHeight - 0.5) * 5
  frame = window.requestAnimationFrame(() => {
    if (stage.value) {
      stage.value.style.setProperty('--drift-x', x + 'px')
      stage.value.style.setProperty('--drift-y', y + 'px')
      stage.value.style.setProperty('--yaw', x * 0.055 + 'deg')
      stage.value.style.setProperty('--pitch', -y * 0.07 + 'deg')
    }
    frame = 0
  })
}
onMounted(() => window.addEventListener('pointermove', move, { passive: true }))
onBeforeUnmount(() => {
  window.removeEventListener('pointermove', move)
  if (frame) window.cancelAnimationFrame(frame)
})
</script>
<template>
  <div
    ref="stage"
    class="campus-stage"
    aria-hidden="true"
    :class="{ 'home-stage': route.name === 'home' }"
    :data-scene="scene.image"
  >
    <Transition name="scene"
      ><div
        class="backdrop-layer"
        :key="route.path + '-' + scene.image"
        :style="{ '--scene-focus': scene.focus }"
      >
        <picture
          ><ActivityPhoto
            :src="imagePath(scene.image)"
            :photo-width="1600"
            :srcset="
              scene.image === 'campus-night'
                ? '/images/campus-night-small.webp 760w, /images/campus-night.webp 1600w'
                : undefined
            "
            sizes="100vw"
            alt=""
            fetchpriority="high"
        /></picture></div
    ></Transition>
    <div class="scene-shade"></div>
    <div class="scene-grain"></div>
  </div>
</template>
