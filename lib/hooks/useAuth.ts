'use client'

import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuthStore } from '../stores/auth'
import { authApi } from '../api/auth'

export function useAuth() {
  const { user, isAuthenticated, login, logout, setUser } = useAuthStore()

  const { data, isLoading } = useQuery({
    queryKey: ['me'],
    queryFn: authApi.me,
    enabled: isAuthenticated,
    staleTime: 5 * 60 * 1000,
    retry: false,
  })

  // Sync fetched user into store (in useEffect to avoid state updates during render)
  useEffect(() => {
    if (data && (!user || user.id !== data.id)) {
      setUser(data)
    }
  }, [data, user, setUser])

  return {
    user: data ?? user,
    isAuthenticated,
    isLoading,
    login,
    logout,
  }
}
