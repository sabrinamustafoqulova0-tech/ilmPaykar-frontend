import { cn } from '@/lib/utils'
import { Skeleton } from '@/components/ui/skeleton'

interface StatsCardProps {
  title: string
  value: string | number | null
  subtitle?: string
  icon: React.ReactNode
  trend?: { value: number; label: string }
  gradient?: string
  textColor?: string
  blobColor?: string
  hoverShadow?: string
  hoverBorder?: string
  overlayGradient?: string
  // legacy compat
  color?: string
}

export function StatsCard({
  title,
  value,
  subtitle,
  icon,
  trend,
  gradient = 'from-emerald-400 to-green-500',
  textColor = 'text-emerald-600 dark:text-emerald-400',
  blobColor = 'bg-emerald-100 dark:bg-emerald-800/30',
  hoverShadow = 'hover:shadow-emerald-200/60 dark:hover:shadow-emerald-900/40',
  hoverBorder = 'hover:border-t-emerald-400 dark:hover:border-t-emerald-500',
  overlayGradient = 'from-emerald-50/60 dark:from-emerald-900/15',
}: StatsCardProps) {
  return (
    <div className={cn(
      'group relative overflow-hidden rounded-2xl',
      'bg-white dark:bg-gray-800',
      'border border-gray-100 dark:border-gray-700',
      'border-t-[3px] border-t-transparent',
      'p-5 shadow-sm',
      'hover:shadow-xl hover:-translate-y-1',
      'transition-all duration-300 ease-out',
      hoverShadow, hoverBorder,
    )}>
      {/* Gradient overlay on hover */}
      <div className={cn(
        'absolute inset-0 bg-gradient-to-br to-transparent',
        'opacity-0 group-hover:opacity-100',
        'transition-opacity duration-300 pointer-events-none rounded-2xl',
        overlayGradient,
      )} />

      {/* Corner blob */}
      <div className={cn(
        'absolute -top-6 -right-6 w-20 h-20 rounded-full',
        'opacity-50 group-hover:opacity-80 group-hover:scale-125',
        'transition-all duration-500',
        blobColor,
      )} />

      {/* Icon */}
      <div className={cn(
        'relative w-10 h-10 rounded-xl',
        'bg-gradient-to-br', gradient,
        'flex items-center justify-center text-white mb-3',
        'shadow-sm group-hover:shadow-md',
        'group-hover:scale-110 transition-all duration-300',
      )}>
        {icon}
      </div>

      <p className="relative text-xs text-gray-500 dark:text-gray-400 font-medium mb-1">{title}</p>
      {value === null ? (
        <Skeleton className="h-7 w-20 mt-1" />
      ) : (
        <p className={cn('relative text-2xl font-bold truncate', textColor)}>{value}</p>
      )}
      {subtitle && (
        <p className="relative text-xs text-gray-400 dark:text-gray-500 mt-0.5">{subtitle}</p>
      )}
      {trend && (
        <p className={cn('relative text-xs mt-1 font-medium', trend.value >= 0 ? 'text-green-600' : 'text-red-500')}>
          {trend.value >= 0 ? '+' : ''}{trend.value}% {trend.label}
        </p>
      )}
    </div>
  )
}
