import { api } from '@/lib/api'

/**
 * Signs the user out: notifies the backend (for audit logging),
 * clears the stored token, and hard-navigates to /login so all
 * in-memory state (polling intervals, cached user data) is dropped.
 */
export async function logout() {
  try {
    await api.post('/auth/logout')
  } catch {
    // Best-effort — sign out locally even if the backend is unreachable
  }
  localStorage.removeItem('token')
  window.location.href = '/login'
}
