'use client'

import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { MeResponse, TokenPair } from '../types/auth'

interface AuthState {
  user: MeResponse | null
  accessToken: string | null
  refreshToken: string | null
  isAuthenticated: boolean
  login: (data: TokenPair & { user?: MeResponse }) => void
  setUser: (user: MeResponse) => void
  logout: () => void
  setTokens: (tokens: TokenPair) => void
}

// Helper to sync auth state to cookie for middleware route protection
function syncCookie(data: Partial<AuthState>) {
  if (typeof document === 'undefined') return
  const value = JSON.stringify({ state: data })
  document.cookie = `paykar-auth=${encodeURIComponent(value)}; path=/; max-age=${7 * 24 * 3600}; SameSite=Lax`
}

function clearCookie() {
  if (typeof document === 'undefined') return
  document.cookie = 'paykar-auth=; path=/; max-age=0'
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,

      login: (data) => {
        if (typeof window !== 'undefined') {
          localStorage.setItem('access_token', data.access_token)
          localStorage.setItem('refresh_token', data.refresh_token)
        }
        const newState = {
          accessToken: data.access_token,
          refreshToken: data.refresh_token,
          user: data.user ?? null,
          isAuthenticated: true,
        }
        set(newState)
        syncCookie({ user: newState.user, isAuthenticated: true })
      },

      setUser: (user) => {
        set({ user })
        syncCookie({ user, isAuthenticated: get().isAuthenticated })
      },

      logout: () => {
        if (typeof window !== 'undefined') {
          localStorage.removeItem('access_token')
          localStorage.removeItem('refresh_token')
        }
        set({ user: null, accessToken: null, refreshToken: null, isAuthenticated: false })
        clearCookie()
      },

      setTokens: (tokens) => {
        if (typeof window !== 'undefined') {
          localStorage.setItem('access_token', tokens.access_token)
          localStorage.setItem('refresh_token', tokens.refresh_token)
        }
        set({ accessToken: tokens.access_token, refreshToken: tokens.refresh_token })
      },
    }),
    {
      name: 'paykar-auth',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
)
