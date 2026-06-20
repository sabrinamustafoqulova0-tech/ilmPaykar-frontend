'use client'

export function t(obj: { ru: string; tj?: string | null } | null | undefined, lang: 'ru' | 'tj' = 'ru'): string {
  if (!obj) return ''
  return (lang === 'tj' && obj.tj) ? obj.tj : obj.ru
}

export type Lang = 'ru' | 'tj'

export const LANG_LABELS: Record<Lang, string> = {
  ru: 'Рус',
  tj: 'Тоҷ',
}
