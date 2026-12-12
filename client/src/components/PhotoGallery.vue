<script setup>
import ActivityPhoto from './ActivityPhoto.vue'
import {
  computed,
  onBeforeUnmount,
  onMounted,
  nextTick,
  ref,
  useId,
  watch,
} from 'vue'
import {
  Camera,
  Expand,
  X,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Pause,
  Play,
} from '@lucide/vue'
import CampusPhoto from './CampusPhoto.vue'
import { imagePath } from '../services/format.js'
import { photoSrcset } from '../services/photos.js'

const props = defineProps({
  photos: { type: Array, required: true },
  label: { type: String, required: true },
  sizes: { type: String, required: true },
  home: Boolean,
})
const current = ref(0)
const intended = ref(0)
const playing = ref(false)
const expanded = ref(false)
const dialog = ref(null)
const expandTrigger = ref(null)
const titleId = useId()
async function openSheet() {
  stop()
  expanded.value = true
  await nextTick()
  if (typeof dialog.value?.showModal === 'function') dialog.value.showModal()
  else dialog.value?.setAttribute('open', '')
}
function restoreFocus() {
  expanded.value = false
  expandTrigger.value?.focus({ preventScroll: true })
}
function closeSheet() {
  if (typeof dialog.value?.close === 'function') dialog.value.close()
  else {
    dialog.value?.removeAttribute('open')
    restoreFocus()
  }
}
const changed = ref(false)
const problem = ref('')
const photo = computed(() => props.photos[current.value] ?? props.photos[0])
const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')
const reduceMotion = ref(Boolean(reduced?.matches))
let version = 0
let timer
let touch
const imageCache = new Set()

function stop() {
  if (playing.value) {
    version++
    intended.value = current.value
    playing.value = false
  }
}
function togglePlayback() {
  if (playing.value) stop()
  else playing.value = true
}
function pauseOnFocus(event) {
  if (!event.target.closest('.gallery-play')) stop()
}

async function step(amount, manual = true) {
  if (manual) stop()
  if (!props.photos.length) return
  const index =
    (intended.value + amount + props.photos.length) % props.photos.length
  intended.value = index
  const request = ++version
  problem.value = ''
  const next = props.photos[index]
  // Decode on demand. Keep the current frame until the requested image is ready.
  try {
    if (index !== current.value && !imageCache.has(next.id)) {
      const preload = new window.Image()
      preload.sizes = props.sizes
      preload.srcset = photoSrcset(next)
      preload.src = imagePath(next.id)
      if (preload.decode) await preload.decode()
      imageCache.add(next.id)
    }
    if (request === version && current.value !== index) {
      changed.value = true
      current.value = index
    }
  } catch {
    if (request === version) {
      intended.value = current.value
      stop()
      problem.value = 'Photo could not load.'
    }
  }
}

function beginSwipe(event) {
  if (event.touches.length !== 1) {
    touch = null
    return
  }
  touch = [event.touches[0].clientX, event.touches[0].clientY]
}
function endSwipe(event) {
  if (!touch || !event.changedTouches.length) return
  const dx = event.changedTouches[0].clientX - touch[0]
  const dy = event.changedTouches[0].clientY - touch[1]
  touch = null
  if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5)
    step(dx < 0 ? 1 : -1)
}
function syncMotion() {
  reduceMotion.value = Boolean(reduced?.matches)
  if (reduceMotion.value) stop()
}
function whenHidden() {
  if (document.hidden) stop()
}

watch([playing, current], () => {
  window.clearTimeout(timer)
  if (playing.value) timer = window.setTimeout(() => step(1, false), 6500)
})
watch(
  () => props.photos,
  () => {
    version++
    changed.value = false
    current.value = intended.value = 0
    problem.value = ''
    stop()
  },
)
onMounted(() => {
  reduced?.addEventListener('change', syncMotion)
  document.addEventListener('visibilitychange', whenHidden)
})
onBeforeUnmount(() => {
  version++
  window.clearTimeout(timer)
  reduced?.removeEventListener('change', syncMotion)
  document.removeEventListener('visibilitychange', whenHidden)
})
</script>

<template>
  <div
    v-if="photo"
    class="photo-gallery"
    role="region"
    aria-roledescription="carousel"
    :aria-label="label"
    @keydown.left.prevent="step(-1)"
    @keydown.right.prevent="step(1)"
    @focusin="pauseOnFocus"
  >
    <div
      class="photo-stage"
      @pointerenter="$event.pointerType === 'mouse' && stop()"
      @touchstart.passive="beginSwipe"
      @touchend.passive="endSwipe"
      @touchcancel="touch = null"
    >
      <button
        ref="expandTrigger"
        type="button"
        class="photo-expand"
        aria-label="Open photo contact sheet"
        title="Open photo contact sheet"
        @click="openSheet"
      >
        <Expand :size="17" />
      </button>
      <span v-if="home" class="photo-index" aria-hidden="true"
        ><i></i>Photo journal</span
      >
      <div
        :key="photo.id"
        class="photo-frame"
        :class="{ 'photo-changed': changed }"
      >
        <CampusPhoto
          v-if="photo.id === 'campus'"
          :sizes="sizes"
          :priority="home"
        />
        <ActivityPhoto
          v-else
          :src="imagePath(photo.id)"
          :srcset="photoSrcset(photo)"
          :sizes="sizes"
          :fetchpriority="current === 0 ? 'high' : 'auto'"
          :width="photo.width"
          :height="photo.height"
          :alt="photo.alt"
          draggable="false"
        />
      </div>
    </div>
    <div class="photo-toolbar">
      <span class="gallery-caption">
        <MapPin
          v-if="photo.id === 'campus'"
          :size="15"
          aria-hidden="true"
        /><Camera v-else :size="15" aria-hidden="true" />
        {{ photo.title }}
      </span>
      <div v-if="photos.length > 1" class="gallery-controls">
        <button
          type="button"
          aria-label="Previous photo"
          title="Previous photo"
          @click="step(-1)"
        >
          <ChevronLeft :size="18" />
        </button>
        <span class="gallery-position" aria-hidden="true"
          >{{ current + 1 }} / {{ photos.length }}</span
        >
        <button
          type="button"
          aria-label="Next photo"
          title="Next photo"
          @click="step(1)"
        >
          <ChevronRight :size="18" />
        </button>
        <button
          v-if="home && !reduceMotion"
          type="button"
          class="gallery-play"
          :aria-label="playing ? 'Pause slideshow' : 'Play slideshow'"
          :title="playing ? 'Pause slideshow' : 'Play slideshow'"
          @click="togglePlayback"
        >
          <Pause v-if="playing" :size="15" /><Play v-else :size="15" />
        </button>
      </div>
    </div>
    <p
      class="visually-hidden"
      :aria-live="playing ? 'off' : 'polite'"
      aria-atomic="true"
    >
      Photo {{ current + 1 }} of {{ photos.length }}. {{ photo.title }}.
    </p>
    <dialog
      ref="dialog"
      class="photo-lightbox"
      :aria-labelledby="titleId"
      @close="restoreFocus"
      @click.self="closeSheet"
      @keydown.esc.stop="closeSheet"
    >
      <div v-if="expanded" class="contact-sheet">
        <div class="sheet-top">
          <div>
            <p class="eyebrow">Contact sheet</p>
            <h2 :id="titleId">{{ label }}</h2>
          </div>
          <button
            class="sheet-close"
            type="button"
            aria-label="Close photo contact sheet"
            autofocus
            @click="closeSheet"
          >
            <X :size="21" />
          </button>
        </div>
        <figure>
          <ActivityPhoto
            :src="imagePath(photo.id)"
            :alt="photo.alt"
            :width="photo.width"
            :height="photo.height"
          />
          <figcaption aria-live="polite">
            {{ current + 1 }} / {{ photos.length }} · {{ photo.title }}
          </figcaption>
        </figure>
        <div class="sheet-strip" aria-label="Select a photograph">
          <button
            v-for="(item, index) in photos"
            :key="item.id"
            :aria-label="'Show ' + item.title"
            :aria-pressed="current === index"
            @click="step(index - intended)"
          >
            <ActivityPhoto
              :src="imagePath(item.id, true)"
              alt=""
              width="84"
              height="55"
            />
          </button>
        </div>
      </div>
    </dialog>
    <p v-if="problem" role="status" class="gallery-error">{{ problem }}</p>
  </div>
</template>
