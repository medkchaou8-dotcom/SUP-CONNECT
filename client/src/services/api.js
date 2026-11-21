export async function api(path, options = {}) {
  const { method = 'GET', body, signal } = options
  const sendJson = body !== undefined || ['POST', 'PATCH'].includes(method)
  const response = await fetch(`/api${path}`, {
    method,
    signal,
    headers: sendJson ? { 'Content-Type': 'application/json' } : undefined,
    body: sendJson ? JSON.stringify(body ?? {}) : undefined,
  })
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
