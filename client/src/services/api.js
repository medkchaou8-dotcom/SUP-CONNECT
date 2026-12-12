export async function api(path, options = {}) {
  const { method = 'GET', body, signal } = options
  const sendJson = body !== undefined || ['POST', 'PATCH'].includes(method)
  const response = await fetch(`/api${path}`, {
    method,
    signal,
    headers: sendJson ? { 'Content-Type': 'application/json' } : undefined,
    body: sendJson ? JSON.stringify(body ?? {}) : undefined,
  })
  if (response.ok && method !== 'GET')
    window.dispatchEvent(new window.Event('supconnect:activity'))
  if (response.status === 204) return null
  const result = await response.json().catch(() => null)
  if (!response.ok) {
    const error = new Error(
      result?.message || 'The request could not be completed. Try again.',
    )
    error.status = response.status
    throw error
  }
  if (result === null)
    throw new Error('The server returned an unexpected response.')
  return result
}

export async function upload(path, file, contentType) {
  const response = await fetch('/api' + path, {
    method: 'PUT',
    headers: { 'Content-Type': contentType },
    body: file,
  })
  const result =
    response.status === 204 ? null : await response.json().catch(() => null)
  if (!response.ok)
    throw new Error(result?.message || 'The upload failed. Please retry.')
  window.dispatchEvent(new window.Event('supconnect:activity'))
  return result
}
