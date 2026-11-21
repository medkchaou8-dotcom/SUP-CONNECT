import { ref, toValue, watch } from 'vue'
import { api } from './api.js'

export function useResource(path) {
  const data = ref(null)
  const loading = ref(false)
  const error = ref('')
  const revision = ref(0)

  watch(
    () => [toValue(path), revision.value],
    async ([url], previous, cleanup) => {
      const controller = new AbortController()
      cleanup(() => controller.abort())
      if (previous?.[0] !== url) data.value = null
      error.value = ''
      loading.value = Boolean(url)
      if (!url) return
      try {
        data.value = await api(url, { signal: controller.signal })
      } catch (problem) {
        if (!controller.signal.aborted) error.value = problem.message
      } finally {
        if (!controller.signal.aborted) loading.value = false
      }
    },
    { immediate: true },
  )

  return { data, loading, error, refresh: () => revision.value++ }
}
