import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { apiFetch, ApiError } from '@/lib/api/client'
import type { BffLoginResponse, LoginRequest, StaffResponse } from '@/lib/api/types'
import { queryClient } from '@/lib/query'
import { AuthContext, type AuthStatus } from './context'
import { onSignedOut } from './signOut'

const CHANNEL_NAME = 'cheflan-admin-auth'
const STALE_AFTER_MS = 5 * 60_000

// Tokens kept by earlier releases must not linger in the browser.
try {
  localStorage.removeItem('cheflan-admin-session')
} catch {
  // storage unavailable: there is nothing to clean
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading')
  const [user, setUser] = useState<StaffResponse | null>(null)
  const userRef = useRef<StaffResponse | null>(null)
  const fetchedAt = useRef(0)
  // Bumped on every change, so an older /me answer that arrives late is ignored.
  const version = useRef(0)
  const channelRef = useRef<BroadcastChannel | null>(null)

  const apply = useCallback((next: StaffResponse | null) => {
    version.current += 1
    // Another tab may have signed in as someone else: their data must not be shown to this user.
    if (!next || (userRef.current && userRef.current.id !== next.id)) queryClient.clear()
    userRef.current = next
    setUser(next)
    setStatus(next ? 'authenticated' : 'anonymous')
  }, [])

  const refetchMe = useCallback(() => {
    const started = ++version.current
    apiFetch<StaffResponse>('/api/bff/me').then(
      (me) => {
        if (started !== version.current) return
        fetchedAt.current = Date.now()
        apply(me)
      },
      (error: unknown) => {
        if (started !== version.current) return
        // A network or server error says nothing about the session: keep a signed-in user.
        if ((error instanceof ApiError && error.status === 401) || !userRef.current) apply(null)
      },
    )
  }, [apply])

  useEffect(() => {
    refetchMe()
  }, [refetchMe])

  useEffect(() => onSignedOut(() => apply(null)), [apply])

  useEffect(() => {
    const onFocus = () => {
      if (Date.now() - fetchedAt.current > STALE_AFTER_MS) refetchMe()
    }
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [refetchMe])

  useEffect(() => {
    const channel = new BroadcastChannel(CHANNEL_NAME)
    channel.onmessage = () => refetchMe()
    channelRef.current = channel
    return () => channel.close()
  }, [refetchMe])

  const login = useCallback(
    async (credentials: LoginRequest) => {
      const response = await apiFetch<BffLoginResponse>('/api/bff/login', { method: 'POST', body: credentials })
      fetchedAt.current = Date.now()
      apply(response.user)
      channelRef.current?.postMessage('changed')
    },
    [apply],
  )

  const logout = useCallback(async () => {
    try {
      await apiFetch('/api/bff/logout', { method: 'POST' })
    } catch {
      // signing out locally regardless
    }
    apply(null)
    channelRef.current?.postMessage('changed')
  }, [apply])

  const signOutLocally = useCallback(() => apply(null), [apply])

  const can = useCallback((code: string) => user?.permissions.includes(code) ?? false, [user])

  const value = useMemo(
    () => ({ status, user, login, logout, signOutLocally, can }),
    [status, user, login, logout, signOutLocally, can],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
