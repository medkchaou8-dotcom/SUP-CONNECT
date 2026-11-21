<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { campusPhoto } from '../../../shared/photos.js'
import { photoSrcset } from '../services/photos.js'

defineProps({ sizes: String, priority: Boolean })

const frame = ref(null)
const image = ref(null)
const canvas = ref(null)
const moving = ref(false)
const motion = window.matchMedia?.(
  '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)',
)
let context
let animation = 0
let x = 0,
  y = 0,
  targetX = 0,
  targetY = 0
const clamp = (value) => Math.min(1, Math.max(-1, value))

function reset() {
  if (animation) window.cancelAnimationFrame(animation)
  animation = 0
  moving.value = false
  x = y = targetX = targetY = 0
}

function paint() {
  animation = 0
  const element = canvas.value
  const source = image.value
  if (!motion?.matches || document.hidden || !source?.naturalWidth || !element)
    return reset()
  x += (targetX - x) * 0.22
  y += (targetY - y) * 0.22
  if (!targetX && !targetY && Math.abs(x) + Math.abs(y) < 0.01) return reset()

  const density = Math.min(window.devicePixelRatio || 1, 1.5)
  const w = Math.round(frame.value.clientWidth * density)
  const h = Math.round(frame.value.clientHeight * density)
  if (!w || !h) return reset()
  if (element.width !== w || element.height !== h) {
    element.width = w
    element.height = h
  }
  context ??= element.getContext('2d', { alpha: false })
  if (!context) return reset()

  // Match the underlying image's centered cover crop and 4% overscan.
  const zoom =
    Math.max(w / source.naturalWidth, h / source.naturalHeight) * 1.04
  const sw = w / zoom,
    sh = h / zoom
  const left = (source.naturalWidth - sw) / 2
  const top = (source.naturalHeight - sh) / 2
  const band = Math.max(2, Math.round(4 * density))

  // The sky, facade and steps sit at progressively closer depths in this
  // particular photo. Map continuous source bands to adjacent output rows.
  function depth(row) {
    const t = Math.min(
      1,
      Math.max(0, ((top + row / zoom) / source.naturalHeight - 0.19) / 0.74),
    )
    return t * t * (3 - 2 * t) - 0.36
  }
  const shiftX = x * Math.min(left * 0.84, sw * 0.019)
  const shiftY = y * Math.min(top * 0.84, sh * 0.012)
  for (let row = 0; row < h; row += band) {
    const end = Math.min(row + band, h)
    const sy = top + row / zoom + shiftY * depth(row)
    const ey = top + end / zoom + shiftY * depth(end)
    context.drawImage(
      source,
      left + shiftX * depth((row + end) / 2),
      sy,
      sw,
      ey - sy,
      0,
      row,
      w,
      end - row,
    )
  }
  moving.value = true
  if (Math.abs(targetX - x) + Math.abs(targetY - y) > 0.004) schedule()
}

function schedule() {
  if (!animation) animation = window.requestAnimationFrame(paint)
}
function move(event) {
  if (!motion?.matches || event.pointerType === 'touch') return
  const rect = frame.value.getBoundingClientRect()
  if (!rect.width || !rect.height) return
  targetX = clamp(((event.clientX - rect.left) * 2) / rect.width - 1)
  targetY = clamp(((event.clientY - rect.top) * 2) / rect.height - 1)
  schedule()
}
function leave() {
  targetX = targetY = 0
  if (moving.value || animation) schedule()
}
onMounted(() => {
  motion?.addEventListener('change', reset)
  document.addEventListener('visibilitychange', reset)
  window.addEventListener('resize', reset)
})
onBeforeUnmount(() => {
  reset()
  motion?.removeEventListener('change', reset)
  document.removeEventListener('visibilitychange', reset)
  window.removeEventListener('resize', reset)
})
</script>

<template>
  <div
    ref="frame"
    class="campus-photo"
    @pointermove="move"
    @pointerleave="leave"
    @pointercancel="leave"
  >
    <img
      ref="image"
      src="/images/campus.webp"
      :srcset="photoSrcset(campusPhoto)"
      :sizes="sizes"
      :alt="campusPhoto.alt"
      :width="campusPhoto.width"
      :height="campusPhoto.height"
      :fetchpriority="priority ? 'high' : 'auto'"
      draggable="false"
    />
    <canvas
      ref="canvas"
      class="campus-depth"
      :class="{ 'is-drawn': moving }"
      aria-hidden="true"
    ></canvas>
  </div>
</template>

<style scoped>
.campus-photo,
.campus-photo img,
.campus-depth {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.campus-photo {
  overflow: hidden;
}
.campus-photo img {
  object-fit: cover;
  object-position: 50% 50%;
}
.campus-depth {
  opacity: 0;
  pointer-events: none;
}
.campus-depth.is-drawn {
  opacity: 1;
}
@media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) {
  .campus-photo img {
    transform: scale(1.04);
  }
}
</style>
