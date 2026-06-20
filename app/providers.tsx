'use client'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ThemeProvider } from 'next-themes'
import { useState, useEffect, useCallback, createContext, useContext } from 'react'
import { Toaster } from '@/components/ui/sonner'
import type { Lang } from '@/lib/utils/locale'

// Language context
interface LangContextType {
  lang: Lang
  setLang: (l: Lang) => void
  isLoaded: boolean
}

const LangContext = createContext<LangContextType>({ 
  lang: 'ru', 
  setLang: () => {},
  isLoaded: false,
})

export function useLang() {
  return useContext(LangContext)
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000,
        retry: (failureCount, error: any) => {
          if (error?.response?.status === 429) return false
          return failureCount < 1
        },
      },
    },
  }))
  
  // Start with default to match server render
  const [lang, setLangState] = useState<Lang>('ru')
  const [isLoaded, setIsLoaded] = useState(false)

  // Load from localStorage after mount (client-side only)
  useEffect(() => {
    const saved = localStorage.getItem('paykar-lang')
    if (saved === 'ru' || saved === 'tj') {
      setLangState(saved)
    }
    setIsLoaded(true)
  }, [])

  const setLang = useCallback((l: Lang) => {
    setLangState(l)
    if (typeof window !== 'undefined') {
      localStorage.setItem('paykar-lang', l)
    }
  }, [])

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
        <LangContext.Provider value={{ lang, setLang, isLoaded }}>
          {children}
          <Toaster richColors position="top-right" />
        </LangContext.Provider>
      </ThemeProvider>
    </QueryClientProvider>
  )
}
