'use client'

import { useState, useEffect } from 'react'
import { useMyBadges, useMyCertificates } from '@/lib/hooks/useCertificates'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Award, Download, Shield, Clock, Star,
  Sparkles, CheckCircle, XCircle, Calendar,
  Trophy, Medal,
} from 'lucide-react'

const LEVEL_CONFIG: Record<string, { label: string; gradient: string; bg: string; text: string }> = {
  bronze: { label: 'Бронза', gradient: 'from-amber-600 to-orange-700', bg: 'bg-amber-100 dark:bg-amber-900/30', text: 'text-amber-700 dark:text-amber-400' },
  silver: { label: 'Серебро', gradient: 'from-gray-400 to-slate-500', bg: 'bg-gray-100 dark:bg-gray-800', text: 'text-gray-600 dark:text-gray-400' },
  gold: { label: 'Золото', gradient: 'from-yellow-400 to-amber-500', bg: 'bg-yellow-100 dark:bg-yellow-900/30', text: 'text-yellow-700 dark:text-yellow-400' },
  platinum: { label: 'Платина', gradient: 'from-purple-400 to-indigo-500', bg: 'bg-purple-100 dark:bg-purple-900/30', text: 'text-purple-700 dark:text-purple-400' },
}

export default function LearnerCertificatesPage() {
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])

  const { data: certificatesData, isLoading: loadingCerts } = useMyCertificates()
  const { data: badges, isLoading: loadingBadges } = useMyBadges()
  const certificates = certificatesData?.items ?? []

  const isLoading = loadingCerts || loadingBadges
  const validCerts = certificates.filter(c => c.is_valid).length
  const totalCerts = certificates.length
  const totalBadges = badges?.filter(b => !b.is_revoked).length ?? 0

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Hero Banner */}
      <div className={`transition-all duration-600 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-amber-500 via-yellow-500 to-orange-500 p-6 md:p-8 text-white shadow-xl shadow-amber-500/20">
          <div className="absolute top-0 right-0 w-72 h-72 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/3 blur-2xl" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/4 blur-xl" />
          <div className="absolute top-8 right-32 w-12 h-12 rounded-full bg-white/5" />

          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center">
                <Trophy className="h-5 w-5" />
              </div>
              <div>
                <p className="text-amber-100/90 text-xs font-medium flex items-center gap-1">
                  <Sparkles className="h-3 w-3" /> Достижения
                </p>
                <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Мои сертификаты</h1>
              </div>
            </div>
            <p className="text-amber-100/80 text-sm max-w-md ml-[52px]">
              Ваши сертификаты и бейджи за пройденные курсы
            </p>

            {!isLoading && (totalCerts > 0 || totalBadges > 0) && (
              <div className="flex items-center gap-2 mt-4 ml-[52px] flex-wrap">
                {totalCerts > 0 && (
                  <span className="inline-flex items-center gap-1.5 bg-white/15 backdrop-blur-sm rounded-lg px-3 py-1.5 border border-white/20 text-sm">
                    <Shield className="h-3.5 w-3.5" /> {totalCerts} сертификатов
                  </span>
                )}
                {validCerts > 0 && (
                  <span className="inline-flex items-center gap-1.5 bg-white/15 backdrop-blur-sm rounded-lg px-3 py-1.5 border border-white/20 text-sm">
                    <CheckCircle className="h-3.5 w-3.5" /> {validCerts} действительных
                  </span>
                )}
                {totalBadges > 0 && (
                  <span className="inline-flex items-center gap-1.5 bg-white/15 backdrop-blur-sm rounded-lg px-3 py-1.5 border border-white/20 text-sm">
                    <Medal className="h-3.5 w-3.5" /> {totalBadges} бейджей
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
        </div>
      ) : (
        <>
          {/* ── Certificates ── */}
          <section className={`space-y-4 transition-all duration-600 delay-75 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Shield className="h-5 w-5 text-amber-500" />
              Сертификаты
              {totalCerts > 0 && (
                <span className="ml-1 text-xs font-bold bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400 px-2 py-0.5 rounded-full">
                  {totalCerts}
                </span>
              )}
            </h2>

            {certificates.length === 0 ? (
              <div className="rounded-2xl border-2 border-white dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm py-12 text-center">
                <div className="w-16 h-16 rounded-2xl bg-gray-50 dark:bg-gray-800/50 flex items-center justify-center mx-auto mb-4">
                  <Shield className="h-8 w-8 text-gray-300 dark:text-gray-600" />
                </div>
                <p className="text-gray-400 font-medium">У вас пока нет сертификатов</p>
                <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">Завершите курс, чтобы получить сертификат</p>
              </div>
            ) : (
              <div className="space-y-3">
                {certificates.map((cert, i) => (
                  <div
                    key={cert.id}
                    className="group rounded-2xl border-2 border-white dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm overflow-hidden hover:shadow-xl hover:border-amber-200 dark:hover:border-amber-800 hover:-translate-y-0.5 transition-all duration-400 animate-in fade-in slide-in-from-bottom-2"
                    style={{ animationDelay: `${i * 60}ms`, animationFillMode: 'both' }}
                  >
                    {/* Top accent */}
                    <div className={`h-1 ${cert.is_valid ? 'bg-gradient-to-r from-amber-400 to-yellow-500' : 'bg-gradient-to-r from-gray-300 to-gray-400 dark:from-gray-600 dark:to-gray-700'}`} />

                    <div className="p-5 flex items-center gap-4">
                      {/* Icon */}
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 transition-transform duration-300 group-hover:scale-110 ${
                        cert.is_valid
                          ? 'bg-gradient-to-br from-amber-100 to-yellow-100 dark:from-amber-900/30 dark:to-yellow-900/30'
                          : 'bg-gray-100 dark:bg-gray-800'
                      }`}>
                        <Shield className={`h-6 w-6 ${cert.is_valid ? 'text-amber-600 dark:text-amber-400' : 'text-gray-400'}`} />
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sm truncate group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors duration-300">
                          {cert.title_ru}
                        </p>
                        <div className="flex items-center gap-3 mt-1.5 flex-wrap text-xs text-gray-400">
                          {/* Validity badge */}
                          {cert.is_valid ? (
                            <span className="inline-flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 px-2 py-0.5 rounded-full">
                              <CheckCircle className="h-3 w-3" /> Действителен
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 font-medium text-red-500 bg-red-50 dark:bg-red-900/20 px-2 py-0.5 rounded-full">
                              <XCircle className="h-3 w-3" /> Недействителен
                            </span>
                          )}
                          <span className="flex items-center gap-1">
                            <span className="text-gray-300 dark:text-gray-600">№</span> {cert.certificate_number}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {new Date(cert.issued_at).toLocaleDateString('ru')}
                          </span>
                          {cert.valid_until && (
                            <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
                              <Clock className="h-3 w-3" />
                              до {new Date(cert.valid_until).toLocaleDateString('ru')}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Download button */}
                      {cert.pdf_url && (
                        <a href={cert.pdf_url} target="_blank" rel="noopener noreferrer">
                          <Button
                            size="sm"
                            variant="outline"
                            className="flex-shrink-0 rounded-xl border-white dark:border-gray-700 shadow-sm hover:shadow-md hover:border-amber-200 dark:hover:border-amber-800 hover:text-amber-600 dark:hover:text-amber-400 transition-all duration-300 gap-1.5"
                          >
                            <Download className="h-3.5 w-3.5" /> PDF
                          </Button>
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* ── Badges ── */}
          <section className={`space-y-4 transition-all duration-600 delay-150 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Medal className="h-5 w-5 text-amber-500" />
              Бейджи
              {totalBadges > 0 && (
                <span className="ml-1 text-xs font-bold bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400 px-2 py-0.5 rounded-full">
                  {totalBadges}
                </span>
              )}
            </h2>

            {!badges || badges.length === 0 ? (
              <div className="rounded-2xl border-2 border-white dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm py-12 text-center">
                <div className="w-16 h-16 rounded-2xl bg-gray-50 dark:bg-gray-800/50 flex items-center justify-center mx-auto mb-4">
                  <Award className="h-8 w-8 text-gray-300 dark:text-gray-600" />
                </div>
                <p className="text-gray-400 font-medium">У вас пока нет бейджей</p>
                <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">Бейджи выдаются за достижения в обучении</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {badges.map((badge, i) => {
                  const level = LEVEL_CONFIG[badge.level] ?? LEVEL_CONFIG.bronze

                  return (
                    <div
                      key={badge.user_badge_id}
                      className={`group rounded-2xl border-2 border-white dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm overflow-hidden hover:shadow-xl hover:-translate-y-1 transition-all duration-400 animate-in fade-in slide-in-from-bottom-2 ${
                        badge.is_revoked ? 'opacity-40 grayscale' : ''
                      }`}
                      style={{ animationDelay: `${i * 60}ms`, animationFillMode: 'both' }}
                    >
                      {/* Gradient top */}
                      <div className={`h-1.5 bg-gradient-to-r ${level.gradient}`} />

                      <div className="p-4 text-center">
                        {/* Badge icon */}
                        <div className="relative mx-auto w-16 h-16 mb-3">
                          <div
                            className="w-16 h-16 rounded-2xl flex items-center justify-center transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3"
                            style={{ backgroundColor: badge.color + '18' }}
                          >
                            {badge.icon_url ? (
                              <img src={badge.icon_url} alt={badge.name_ru} className="w-8 h-8 object-contain" />
                            ) : (
                              <Award className="h-8 w-8" style={{ color: badge.color }} />
                            )}
                          </div>
                          {badge.is_featured && (
                            <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-gradient-to-br from-amber-400 to-yellow-500 flex items-center justify-center shadow-md">
                              <Star className="h-3 w-3 text-white fill-white" />
                            </div>
                          )}
                        </div>

                        {/* Name */}
                        <p className="text-sm font-semibold truncate group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors duration-300">
                          {badge.name_ru}
                        </p>

                        {/* Level */}
                        <div className="mt-2">
                          <span className={`inline-flex items-center text-[11px] font-semibold px-2 py-0.5 rounded-full ${level.bg} ${level.text}`}>
                            {level.label}
                          </span>
                        </div>

                        {/* Points */}
                        {badge.points_value > 0 && (
                          <p className="text-xs text-amber-500 mt-2 font-medium flex items-center justify-center gap-1">
                            <Star className="h-3 w-3 fill-amber-500" /> {badge.points_value} баллов
                          </p>
                        )}

                        {/* Date */}
                        <p className="text-[10px] text-gray-400 mt-1.5">
                          {new Date(badge.awarded_at).toLocaleDateString('ru')}
                        </p>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}
