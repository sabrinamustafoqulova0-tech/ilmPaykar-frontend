'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useLang } from '@/app/providers'
import { useKBArticles, useKBFAQ, useKBBookmarks, useKBSearch } from '@/lib/hooks/useKnowledgeBase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Search, FileText, HelpCircle, Bookmark, ChevronRight, Sparkles } from 'lucide-react'
import { cn } from '@/lib/utils'

export default function LearnerKnowledgeBasePage() {
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])

  const [searchQuery, setSearchQuery] = useState('')
  const { lang } = useLang()

  const { data: articles, isLoading } = useKBArticles({ limit: 20, language: lang })
  const { data: faqs } = useKBFAQ({ featured_only: true, limit: 20, language: lang })
  const { data: bookmarks } = useKBBookmarks({ language: lang })
  const searchMut = useKBSearch()
  const router = useRouter()

  useEffect(() => {
    searchMut.reset()
  }, [lang, searchMut])

  const handleSearch = () => {
    if (searchQuery.length < 2) return
    searchMut.mutate({ query: searchQuery, language: lang })
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header Banner */}
      <div className={`transition-all duration-700 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-600 via-indigo-500 to-violet-500 p-6 md:p-8 text-white shadow-xl shadow-blue-500/20">
        <div className="absolute -top-12 -right-12 w-56 h-56 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-10 -left-10 w-44 h-44 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute top-6 right-24 w-14 h-14 rounded-full bg-white/5" />

        <div className="relative">
          <p className="text-blue-100/90 text-sm font-medium mb-1 flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5" /> Знания
          </p>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight">База знаний</h1>
          <p className="text-blue-100/80 mt-2 text-sm md:text-base max-w-md leading-relaxed">
            Статьи, руководства и часто задаваемые вопросы
          </p>
        </div>

        {/* Search inside banner */}
        <div className="relative mt-4 flex gap-2 max-w-lg">

          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/50" />
            <Input
              placeholder="Поиск по базе знаний..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSearch()}
              className="pl-9 bg-white/15 border-white/20 text-white placeholder:text-white/50 rounded-xl backdrop-blur-sm"
            />
          </div>
          <Button onClick={handleSearch} disabled={searchMut.isPending} className="bg-white/20 hover:bg-white/30 border border-white/20 text-white backdrop-blur-sm rounded-xl">
            Найти
          </Button>
        </div>
      </div>
      </div>

      {/* Search Results */}
      {searchMut.isPending && (
        <div className={`rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 p-4 shadow-sm transition-all duration-500 ${mounted ? 'opacity-100' : 'opacity-0'}`}>
          <div className="space-y-3">
            {Array(3).fill(0).map((_, i) => <Skeleton key={i} className="h-14 rounded-xl" />)}
          </div>
        </div>
      )}
      {searchMut.data && !searchMut.isPending && (
        <div className={`rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 p-4 shadow-sm animate-in fade-in duration-500`}>
          <p className="text-sm font-semibold mb-3 flex items-center gap-2">
            <Search className="h-4 w-4 text-blue-500" />
            Результаты поиска ({searchMut.data.total_count})
          </p>
          {searchMut.data.articles.length === 0 && searchMut.data.faqs.length === 0 ? (
            <p className="text-gray-400 text-sm animate-in fade-in">Ничего не найдено</p>
          ) : (
            <div className="space-y-2">
              {searchMut.data.articles.map((a, i) => (
                <div 
                  key={a.id} 
                  onClick={() => router.push(`/knowledge-base/${a.slug || a.id}`)} 
                  className="flex items-center gap-3 p-3 rounded-xl hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors cursor-pointer animate-in fade-in slide-in-from-bottom-1"
                  style={{ animationDelay: `${i * 30}ms`, animationFillMode: 'both' }}
                >
                  <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center flex-shrink-0">
                    <FileText className="h-4 w-4 text-blue-500" />
                  </div>
                  <div className="min-w-0 flex-1"><p className="text-sm font-medium truncate">{a.title}</p>{a.excerpt && <p className="text-xs text-gray-500 line-clamp-1">{a.excerpt}</p>}</div>
                  <ChevronRight className="h-4 w-4 text-gray-300 flex-shrink-0" />
                </div>
              ))}
              {searchMut.data.faqs.map((f, i) => (
                <div 
                  key={f.id} 
                  className="flex items-center gap-3 p-3 rounded-xl hover:bg-amber-50 dark:hover:bg-amber-900/20 transition-colors animate-in fade-in slide-in-from-bottom-1"
                  style={{ animationDelay: `${(searchMut.data.articles.length + i) * 30}ms`, animationFillMode: 'both' }}
                >
                  <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center flex-shrink-0">
                    <HelpCircle className="h-4 w-4 text-amber-500" />
                  </div>
                  <div className="min-w-0"><p className="text-sm font-medium truncate">{f.question}</p><p className="text-xs text-gray-500 line-clamp-1">{f.answer}</p></div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <Tabs defaultValue="articles" className={`transition-all duration-700 delay-200 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <TabsList className="rounded-xl">
          <TabsTrigger value="articles" className="rounded-lg">Статьи</TabsTrigger>
          <TabsTrigger value="faq" className="rounded-lg">FAQ</TabsTrigger>
          <TabsTrigger value="bookmarks" className="rounded-lg">Закладки ({bookmarks?.length ?? 0})</TabsTrigger>
        </TabsList>

        <TabsContent value="articles" className="mt-4">
          {isLoading ? (
            <div className="space-y-3">{Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}</div>
          ) : !articles || articles.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-gray-800 border border-dashed border-gray-200 dark:border-gray-700 py-16 flex flex-col items-center justify-center text-center animate-in fade-in duration-500">
              <div className="w-16 h-16 rounded-2xl bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center mb-4">
                <FileText className="h-8 w-8 text-blue-300" />
              </div>
              <p className="font-semibold text-gray-700 dark:text-gray-200">Нет статей</p>
              <p className="text-gray-400 text-sm mt-1">Статьи появятся здесь</p>
            </div>
          ) : (
            <div className="space-y-3">{articles.map((a, i) => (
              <div
                key={a.id}
                onClick={() => router.push(`/knowledge-base/${a.slug || a.id}`)}
                className={cn(
                  'group relative overflow-hidden rounded-2xl bg-white dark:bg-gray-800',
                  'border border-gray-100 dark:border-gray-700',
                  'border-t-[3px] border-t-transparent',
                  'p-4 cursor-pointer',
                  'hover:shadow-lg hover:-translate-y-0.5',
                  'hover:border-t-blue-400 dark:hover:border-t-blue-500',
                  'hover:shadow-blue-100/60 dark:hover:shadow-blue-900/30',
                  'transition-all duration-300',
                  'animate-in fade-in slide-in-from-bottom-2',
                )}
                style={{ animationDelay: `${i * 50}ms`, animationFillMode: 'both' }}
              >
                <div className="absolute inset-0 bg-gradient-to-br from-blue-50/40 to-transparent dark:from-blue-900/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none rounded-2xl" />
                <div className="relative flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center flex-shrink-0 shadow-sm group-hover:scale-110 transition-transform duration-300">
                    <FileText className="h-5 w-5 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">{a.title}</p>
                    {a.excerpt && <p className="text-xs text-gray-500 line-clamp-1 mt-0.5">{a.excerpt}</p>}
                    <div className="flex gap-2 mt-1.5 flex-wrap">
                      {a.is_featured && <Badge className="text-[10px] bg-gradient-to-r from-amber-100 to-yellow-100 text-amber-700 dark:from-amber-900/30 dark:to-yellow-900/30 dark:text-amber-300">Избранная</Badge>}
                      <span className="text-[10px] text-gray-400">{a.view_count} просмотров</span>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-gray-300 group-hover:text-blue-400 group-hover:translate-x-0.5 transition-all flex-shrink-0" />
                </div>
              </div>
            ))}</div>
          )}
        </TabsContent>

        <TabsContent value="faq" className="mt-4">
          {!faqs || faqs.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-gray-800 border border-dashed border-gray-200 dark:border-gray-700 py-16 flex flex-col items-center justify-center text-center animate-in fade-in duration-500">
              <div className="w-16 h-16 rounded-2xl bg-amber-50 dark:bg-amber-900/30 flex items-center justify-center mb-4">
                <HelpCircle className="h-8 w-8 text-amber-300" />
              </div>
              <p className="font-semibold text-gray-700 dark:text-gray-200">Нет FAQ</p>
            </div>
          ) : (
            <div className="space-y-3">{faqs.map((f, i) => (
              <div 
                key={f.id} 
                className={cn(
                  'rounded-2xl bg-white dark:bg-gray-800',
                  'border border-gray-100 dark:border-gray-700 p-4',
                  'hover:shadow-md transition-shadow',
                  'animate-in fade-in slide-in-from-bottom-2',
                )}
                style={{ animationDelay: `${i * 50}ms`, animationFillMode: 'both' }}
              >
                <p className="text-sm font-semibold flex items-center gap-2">
                  <HelpCircle className="h-4 w-4 text-amber-500 flex-shrink-0" />
                  {f.question}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-2 ml-6">{f.answer}</p>
              </div>
            ))}</div>
          )}
        </TabsContent>

        <TabsContent value="bookmarks" className="mt-4">
          {!bookmarks || bookmarks.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-gray-800 border border-dashed border-gray-200 dark:border-gray-700 py-16 flex flex-col items-center justify-center text-center animate-in fade-in duration-500">
              <div className="w-16 h-16 rounded-2xl bg-amber-50 dark:bg-amber-900/30 flex items-center justify-center mb-4">
                <Bookmark className="h-8 w-8 text-amber-300" />
              </div>
              <p className="font-semibold text-gray-700 dark:text-gray-200">Нет закладок</p>
              <p className="text-gray-400 text-sm mt-1">Сохраняйте полезные статьи</p>
            </div>
          ) : (
            <div className="space-y-3">{bookmarks.map((b, i) => (
              <div 
                key={b.id} 
                onClick={() => router.push(`/knowledge-base/${b.article_slug || b.article_id}`)} 
                className={cn(
                  'group rounded-2xl bg-white dark:bg-gray-800',
                  'border border-gray-100 dark:border-gray-700',
                  'p-4 cursor-pointer',
                  'hover:shadow-md hover:-translate-y-0.5 transition-all duration-300',
                  'animate-in fade-in slide-in-from-bottom-2',
                )}
                style={{ animationDelay: `${i * 50}ms`, animationFillMode: 'both' }}
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center flex-shrink-0">
                    <Bookmark className="h-4 w-4 text-amber-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">{b.article_title}</p>
                    {b.note && <p className="text-xs text-gray-500 mt-0.5">{b.note}</p>}
                  </div>
                  <ChevronRight className="h-4 w-4 text-gray-300 group-hover:text-amber-400 group-hover:translate-x-0.5 transition-all flex-shrink-0" />
                </div>
              </div>
            ))}</div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
