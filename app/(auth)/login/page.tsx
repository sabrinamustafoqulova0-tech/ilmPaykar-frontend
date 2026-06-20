'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { authApi } from '@/lib/api/auth'
import { Phone, ArrowRight, Shield } from 'lucide-react'
import { cn } from '@/lib/utils'

const PREFIX = '+992'
const DIGITS_LEN = 9

export default function LoginPage() {
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)
  const [digits, setDigits] = useState('')
  const [loading, setLoading] = useState(false)
  const [focused, setFocused] = useState(false)
  const [error, setError] = useState('')

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, DIGITS_LEN)
    setDigits(raw)
    if (error) setError('')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (digits.length !== DIGITS_LEN) {
      setError('Введите ровно 9 цифр номера')
      inputRef.current?.focus()
      return
    }
    setLoading(true)
    try {
      const phone = PREFIX + digits
      await authApi.requestOtp({ phone })
      sessionStorage.setItem('otp_phone', phone)
      toast.success('Код отправлен на ваш номер')
      router.push('/otp')
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      toast.error(msg || 'Ошибка отправки кода')
    } finally {
      setLoading(false)
    }
  }

  const isFull = digits.length === DIGITS_LEN
  const progress = (digits.length / DIGITS_LEN) * 100

  return (
    <div className={cn(
      'relative overflow-hidden rounded-3xl p-8',
      'bg-white/75 dark:bg-gray-900/75 backdrop-blur-2xl',
      'border border-white/90 dark:border-white/10',
      'shadow-2xl shadow-black/8 dark:shadow-black/40',
    )}>

      {/* Inner glow */}
      <div className="absolute -top-20 -right-20 w-56 h-56 rounded-full bg-gradient-to-br from-emerald-400/25 to-teal-300/10 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-14 -left-14 w-48 h-48 rounded-full bg-gradient-to-br from-green-400/20 to-emerald-300/10 blur-3xl pointer-events-none" />

      <div className="relative space-y-8">

        {/* Header */}
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
            Вход в систему
          </h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1.5 leading-relaxed">
            Введите номер телефона — мы отправим вам код подтверждения
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5">

          <div className="space-y-2.5">
            <label className="block text-[11px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500">
              Номер телефона
            </label>

            {/* Phone input container */}
            <div
              onClick={() => inputRef.current?.focus()}
              className={cn(
                'flex items-center rounded-2xl cursor-text overflow-hidden',
                'border-2 transition-all duration-300',
                'bg-gray-50/80 dark:bg-gray-800/60',
                focused && !error
                  ? 'border-emerald-400 dark:border-emerald-500 shadow-lg shadow-emerald-500/15 dark:shadow-emerald-500/10'
                  : error
                  ? 'border-red-400 dark:border-red-500 shadow-sm shadow-red-400/15'
                  : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600',
              )}
            >
              {/* Fixed prefix — cannot be edited */}
              <div className={cn(
                'flex items-center gap-2.5 px-4 py-3.5 flex-shrink-0 select-none',
                'border-r-2 transition-colors duration-300',
                focused
                  ? 'border-emerald-200 dark:border-emerald-700'
                  : 'border-gray-200 dark:border-gray-700',
              )}>
                <div className={cn(
                  'w-7 h-7 rounded-lg flex items-center justify-center transition-all duration-300',
                  focused
                    ? 'bg-emerald-100 dark:bg-emerald-900/50 scale-105'
                    : 'bg-gray-100 dark:bg-gray-700',
                )}>
                  <Phone className={cn(
                    'h-3.5 w-3.5 transition-colors duration-300',
                    focused
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-gray-400 dark:text-gray-500',
                  )} />
                </div>
                <span className={cn(
                  'text-sm font-bold tracking-wide transition-colors duration-300',
                  focused
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-gray-500 dark:text-gray-400',
                )}>
                  +992
                </span>
              </div>

              {/* Digit-only input */}
              <input
                ref={inputRef}
                type="text"
                inputMode="numeric"
                placeholder="XX XXX XXXX"
                value={digits}
                onChange={handleChange}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                maxLength={DIGITS_LEN}
                className={cn(
                  'flex-1 bg-transparent outline-none px-4 py-3.5 min-w-0',
                  'text-gray-800 dark:text-white text-sm font-semibold tracking-widest',
                  'placeholder:text-gray-300 dark:placeholder:text-gray-600 placeholder:font-normal placeholder:tracking-normal',
                )}
              />

              {/* Digit counter */}
              {digits.length > 0 && (
                <div className="pr-4 flex-shrink-0 animate-in fade-in duration-200">
                  <span className={cn(
                    'text-xs font-mono font-bold tabular-nums transition-colors duration-300',
                    isFull
                      ? 'text-emerald-500 dark:text-emerald-400'
                      : 'text-gray-400 dark:text-gray-500',
                  )}>
                    {digits.length}/{DIGITS_LEN}
                  </span>
                </div>
              )}
            </div>

            {/* Progress bar */}
            <div className="h-1 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
              <div
                className={cn(
                  'h-full rounded-full transition-all duration-500 ease-out',
                  isFull
                    ? 'bg-gradient-to-r from-emerald-400 to-teal-400'
                    : 'bg-gradient-to-r from-emerald-400 to-emerald-300',
                )}
                style={{ width: `${progress}%` }}
              />
            </div>

            {/* Error message */}
            {error && (
              <p className="text-xs text-red-500 dark:text-red-400 animate-in fade-in slide-in-from-top-1 duration-200 flex items-center gap-1.5">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-500 flex-shrink-0" />
                {error}
              </p>
            )}
          </div>

          {/* Submit button */}
          <button
            type="submit"
            disabled={loading}
            className={cn(
              'relative w-full py-3.5 rounded-2xl font-semibold text-sm text-white overflow-hidden',
              'bg-gradient-to-r from-emerald-500 via-green-500 to-teal-500',
              'transition-all duration-300',
              'flex items-center justify-center gap-2.5',
              !loading
                ? 'hover:shadow-xl hover:shadow-emerald-500/35 hover:-translate-y-0.5 active:translate-y-0 active:shadow-md'
                : 'opacity-65 cursor-not-allowed',
            )}
          >
            {/* Shine sweep on hover */}
            <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/15 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700 pointer-events-none" />

            {loading ? (
              <>
                <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                Отправка...
              </>
            ) : (
              <>
                Получить код подтверждения
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>

        </form>

        {/* Trust badge */}
        <div className="flex items-center justify-center gap-1.5 text-[11px] text-gray-400 dark:text-gray-600">
          <Shield className="h-3 w-3 text-emerald-400/80" />
          Безопасная авторизация
        </div>

      </div>
    </div>
  )
}
