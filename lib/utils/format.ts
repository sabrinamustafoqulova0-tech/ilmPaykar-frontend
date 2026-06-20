import { format, formatDistanceToNow, parseISO } from 'date-fns'
import { ru } from 'date-fns/locale'

function ensureUtc(dateStr: string): string {
  if (dateStr.endsWith('Z') || dateStr.includes('+') || dateStr.match(/[+-]\d{2}:\d{2}$/)) {
    return dateStr
  }
  return dateStr + 'Z'
}

export function formatDate(dateStr: string | null | undefined, fmt = 'dd.MM.yyyy'): string {
  if (!dateStr) return '—'
  try {
    return format(parseISO(ensureUtc(dateStr)), fmt, { locale: ru })
  } catch {
    return dateStr
  }
}

export function formatRelative(dateStr: string | null | undefined): string {
  if (!dateStr) return ''
  try {
    return formatDistanceToNow(parseISO(ensureUtc(dateStr)), { addSuffix: true, locale: ru })
  } catch {
    return dateStr
  }
}

export function formatPoints(points: number): string {
  return new Intl.NumberFormat('ru-RU').format(points)
}

export function formatPercent(value: number): string {
  return `${Math.round(value)}%`
}
