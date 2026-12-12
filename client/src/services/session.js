import { reactive } from 'vue'
import { api } from './api.js'

export const session = reactive({
  user: null,
  demoAccounts: false,
  ready: false,
  mailMode: '',
  delivery: '',
})
let sessionRequest

export function loadSession() {
  if (session.ready) return Promise.resolve()
  sessionRequest ??= api('/auth/session')
    .then((result) => {
      Object.assign(session, result, { ready: true })
    })
    .finally(() => {
      sessionRequest = undefined
    })
  return sessionRequest
}

export async function authenticate(mode, body) {
  await loadSession()
  const result = await api(`/auth/${mode}`, { method: 'POST', body })
  session.delivery = result.delivery || ''
  session.user = result.user
  session.ready = true
}

export async function signOut() {
  await api('/auth/logout', { method: 'POST' })
  session.user = null
}
