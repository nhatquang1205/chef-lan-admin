import { apiFetch, ApiError, type ApiFetchOptions } from './client'
import { signOutLocally } from '@/lib/auth/signOut'

export async function adminFetch<T = void>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  try {
    return await apiFetch<T>(path, options)
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) signOutLocally()
    throw error
  }
}
