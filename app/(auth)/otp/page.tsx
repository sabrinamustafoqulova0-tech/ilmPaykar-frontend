'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { authApi } from '@/lib/api/auth'
import { useAuthStore } from '@/lib/stores/auth'
import { ADMIN_ROLES, UserRole } from '@/lib/types/auth'
import { ArrowLeft, ArrowRight, ShieldCheck } from 'lucide-react'
import { cn } from '@/lib/utils'

const OTP_LENGTH = 6
const RESEND_SECONDS = 60

export default function OTPPage() {
  const router = useRouter()
  const { login } = useAuthStore()
  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(''))
  const [loading, setLoading] = useState(false)
  const [resending, setResending] = useState(false)
  const [countdown, setCountdown] = useState(RESEND_SECONDS)
  const [phone, setPhone] = useState('')
  const [error, setError] = useState('')
  const inputRefs = useRef<(HTMLInputElement | null)[]>([])

  useEffect(() => {
    const savedPhone = sessionStorage.getItem('otp_phone')
    if (!savedPhone) { router.push('/login'); return }
    setPhone(savedPhone)
    inputRefs.current[0]?.focus()
  }, [router])

  useEffect(() => {
    if (countdown <= 0) return
    const timer = setInterval(() => setCountdown(c => c - 1), 1000)
    return () => clearInterval(timer)
  }, [countdown])

  const handleInput = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return
    if (error) setError('')
    const next = [...otp]
    next[index] = value.slice(-1)
    setOtp(next)
    if (value && index < OTP_LENGTH - 1) inputRefs.current[index + 1]?.focus()
    if (next.every(d => d) && next.join('').length === OTP_LENGTH) handleVerify(next.join(''))
  }

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) inputRefs.current[index - 1]?.focus()
  }

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault()
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH)
    if (!pasted) return
    const next = Array(OTP_LENGTH).fill('')
    pasted.split('').forEach((d, i) => { next[i] = d })
    setOtp(next)
    const focusIdx = Math.min(pasted.length, OTP_LENGTH - 1)
    inputRefs.current[focusIdx]?.focus()
    if (pasted.length === OTP_LENGTH) handleVerify(pasted)
  }

  const handleVerify = async (code?: string) => {
    const otpCode = code || otp.join('')
    if (otpCode.length !== OTP_LENGTH) {
      setError('Введите все 6 цифр')
      return
    }
    setLoading(true)
    try {
      const tokens = await authApi.verifyOtp({ phone, code: otpCode })
      login(tokens)
      const user = await authApi.me()
      login({ ...tokens, user })
      sessionStorage.removeItem('otp_phone')
      router.push(ADMIN_ROLES.includes(user.system_role as UserRole) ? '/admin/dashboard' : '/dashboard')
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      toast.error(msg || 'Неверный код')
      setError('Неверный код, попробуйте ещё раз')
      setOtp(Array(OTP_LENGTH).fill(''))
      inputRefs.current[0]?.focus()
    } finally {
      setLoading(false)
    }
  }

  const handleResend = async () => {
    setResending(true)
    try {
      await authApi.requestOtp({ phone })
      setCountdown(RESEND_SECONDS)
      setOtp(Array(OTP_LENGTH).fill(''))
      setError('')
      toast.success('Код отправлен повторно')
      inputRefs.current[0]?.focus()
    } catch {
      toast.error('Ошибка повторной отправки')
    } finally {
      setResending(false)
    }
  }

  const maskedPhone = phone.replace(/(\+\d{3})(\d{2})(\d{3})(\d{4})/, '$1 $2 *** $4')
  const filledCount = otp.filter(d => d).length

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
          <div className="w-11 h-11 rounded-2xl bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center mb-5">
            <ShieldCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
            Введите код
          </h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1.5 leading-relaxed">
            Мы отправили 6-значный код на{' '}
            <span className="font-semibold text-gray-700 dark:text-gray-200">{maskedPhone}</span>
          </p>
        </div>

        <div className="space-y-6">

          {/* OTP inputs */}
          <div className="flex gap-2.5 justify-center" onPaste={handlePaste}>
            {otp.map((digit, i) => (
              <input
                key={i}
                ref={el => { inputRefs.current[i] = el }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={e => handleInput(i, e.target.value)}
                onKeyDown={e => handleKeyDown(i, e)}
                className={cn(
                  'w-12 h-14 text-center text-xl font-bold rounded-2xl outline-none',
                  'border-2 transition-all duration-200',
                  'bg-gray-50 dark:bg-gray-800/60',
                  'text-gray-900 dark:text-white',
                  digit
                    ? error
                      ? 'border-red-400 dark:border-red-500 bg-red-50/50 dark:bg-red-900/10'
                      : 'border-emerald-400 dark:border-emerald-500 bg-emerald-50/60 dark:bg-emerald-900/20 scale-105'
                    : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600',
                  'focus:border-emerald-500 dark:focus:border-emerald-400',
                  'focus:ring-4 focus:ring-emerald-400/20 dark:focus:ring-emerald-500/15',
                  'focus:scale-110 focus:shadow-lg focus:shadow-emerald-500/15',
                )}
              />
            ))}
          </div>

          {/* Progress dots */}
          <div className="flex items-center justify-center gap-1.5">
            {Array.from({ length: OTP_LENGTH }).map((_, i) => (
              <div
                key={i}
                className={cn(
                  'rounded-full transition-all duration-300',
                  i < filledCount
                    ? 'w-4 h-1.5 bg-gradient-to-r from-emerald-400 to-teal-400'
                    : 'w-1.5 h-1.5 bg-gray-200 dark:bg-gray-700',
                )}
              />
            ))}
          </div>

          {/* Error */}
          {error && (
            <p className="text-xs text-red-500 dark:text-red-400 text-center animate-in fade-in slide-in-from-top-1 duration-200 flex items-center justify-center gap-1.5">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-500 flex-shrink-0" />
              {error}
            </p>
          )}

          {/* Submit button */}
          <button
            onClick={() => handleVerify()}
            disabled={loading || filledCount < OTP_LENGTH}
            className={cn(
              'relative w-full py-3.5 rounded-2xl font-semibold text-sm text-white overflow-hidden',
              'bg-gradient-to-r from-emerald-500 via-green-500 to-teal-500',
              'transition-all duration-300',
              'flex items-center justify-center gap-2.5',
              !loading && filledCount === OTP_LENGTH
                ? 'hover:shadow-xl hover:shadow-emerald-500/35 hover:-translate-y-0.5 active:translate-y-0'
                : 'opacity-55 cursor-not-allowed',
            )}
          >
            {loading ? (
              <>
                <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                Проверка...
              </>
            ) : (
              <>
                Войти
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>

          {/* Resend */}
          <div className="text-center text-sm">
            {countdown > 0 ? (
              <p className="text-gray-400 dark:text-gray-500">
                Повторная отправка через{' '}
                <span className="font-bold text-gray-600 dark:text-gray-300 tabular-nums">
                  {countdown}
                </span>{' '}
                сек
              </p>
            ) : (
              <button
                onClick={handleResend}
                disabled={resending}
                className="text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 font-semibold transition-colors underline-offset-2 hover:underline disabled:opacity-50"
              >
                {resending ? 'Отправка...' : 'Отправить повторно'}
              </button>
            )}
          </div>

          {/* Back */}
          <button
            onClick={() => router.push('/login')}
            className="flex items-center justify-center gap-1.5 w-full text-xs text-gray-400 dark:text-gray-600 hover:text-gray-600 dark:hover:text-gray-400 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Изменить номер телефона
          </button>

        </div>
      </div>
    </div>
  )
}
