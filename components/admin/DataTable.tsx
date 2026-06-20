'use client'

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { ChevronLeft, ChevronRight } from 'lucide-react'

export interface Column<T> {
  key: string
  header: string
  render?: (row: T) => React.ReactNode
  className?: string
}

interface DataTableProps<T extends { id: number }> {
  columns: Column<T>[]
  data: T[] | undefined
  isLoading?: boolean
  total?: number
  page?: number
  pageSize?: number
  onPageChange?: (page: number) => void
  onRowClick?: (row: T) => void
  selectable?: boolean
  selectedIds?: Set<number>
  onSelectionChange?: (ids: Set<number>) => void
}

function Checkbox({ checked, indeterminate, onChange, className }: {
  checked: boolean
  indeterminate?: boolean
  onChange: (checked: boolean) => void
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={e => { e.stopPropagation(); onChange(!checked) }}
      className={cn(
        'w-4 h-4 rounded border-2 flex items-center justify-center flex-shrink-0 transition-all duration-150',
        checked || indeterminate
          ? 'bg-emerald-500 border-emerald-500'
          : 'bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 hover:border-emerald-400',
        className,
      )}
    >
      {indeterminate && !checked ? (
        <span className="w-2 h-0.5 bg-white rounded-full" />
      ) : checked ? (
        <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 10 10">
          <path d="M1.5 5l2.5 2.5 4.5-4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ) : null}
    </button>
  )
}

export function DataTable<T extends { id: number }>({
  columns,
  data,
  isLoading,
  total = 0,
  page = 1,
  pageSize = 20,
  onPageChange,
  onRowClick,
  selectable,
  selectedIds,
  onSelectionChange,
}: DataTableProps<T>) {
  const totalPages = Math.ceil(total / pageSize)
  const selected = selectedIds ?? new Set<number>()

  const pageIds = data?.map(r => r.id) ?? []
  const allPageSelected = pageIds.length > 0 && pageIds.every(id => selected.has(id))
  const somePageSelected = pageIds.some(id => selected.has(id)) && !allPageSelected

  const toggleAll = () => {
    if (!onSelectionChange) return
    if (allPageSelected) {
      const next = new Set(selected)
      pageIds.forEach(id => next.delete(id))
      onSelectionChange(next)
    } else {
      const next = new Set(selected)
      pageIds.forEach(id => next.add(id))
      onSelectionChange(next)
    }
  }

  const toggleRow = (id: number) => {
    if (!onSelectionChange) return
    const next = new Set(selected)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    onSelectionChange(next)
  }

  // Build visible page numbers
  const getPageNumbers = () => {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1)
    const pages: (number | '...')[] = []
    if (page <= 4) {
      pages.push(1, 2, 3, 4, 5, '...', totalPages)
    } else if (page >= totalPages - 3) {
      pages.push(1, '...', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages)
    } else {
      pages.push(1, '...', page - 1, page, page + 1, '...', totalPages)
    }
    return pages
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-gray-100 dark:border-gray-700 overflow-hidden shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-50/80 dark:bg-gray-800/60 border-b border-gray-100 dark:border-gray-700">
              {selectable && (
                <TableHead className="w-10 pl-4">
                  <Checkbox
                    checked={allPageSelected}
                    indeterminate={somePageSelected}
                    onChange={toggleAll}
                  />
                </TableHead>
              )}
              {columns.map(col => (
                <TableHead key={col.key} className={cn('text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide', col.className)}>
                  {col.header}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array(8).fill(0).map((_, i) => (
                <TableRow key={i} className="border-b border-gray-50 dark:border-gray-800">
                  {selectable && <TableCell className="w-10 pl-4"><Skeleton className="h-4 w-4 rounded" /></TableCell>}
                  {columns.map(col => (
                    <TableCell key={col.key}>
                      <Skeleton className="h-5 w-full max-w-32 rounded-lg" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : !data || data.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length + (selectable ? 1 : 0)} className="text-center text-gray-400 py-16">
                  <div className="flex flex-col items-center gap-2">
                    <div className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                      <span className="text-2xl opacity-40">📋</span>
                    </div>
                    <p className="text-sm">Нет данных</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              data.map(row => {
                const isSelected = selected.has(row.id)
                return (
                  <TableRow
                    key={row.id}
                    onClick={() => onRowClick?.(row)}
                    className={cn(
                      'group border-b border-gray-50 dark:border-gray-800/60',
                      onRowClick ? 'cursor-pointer' : '',
                      isSelected
                        ? 'bg-emerald-50/60 dark:bg-emerald-900/15 hover:bg-emerald-50 dark:hover:bg-emerald-900/20'
                        : 'hover:bg-gray-50/80 dark:hover:bg-gray-800/40',
                      'transition-colors duration-100',
                    )}
                  >
                    {selectable && (
                      <TableCell className="w-10 pl-4">
                        <Checkbox checked={isSelected} onChange={() => toggleRow(row.id)} />
                      </TableCell>
                    )}
                    {columns.map(col => (
                      <TableCell key={col.key} className={col.className}>
                        {col.render ? col.render(row) : String((row as Record<string, unknown>)[col.key] ?? '—')}
                      </TableCell>
                    ))}
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* ── Pagination ── */}
      {totalPages > 1 && onPageChange && (
        <div className="flex items-center justify-between gap-4 px-1">
          <p className="text-sm text-gray-400 dark:text-gray-500 whitespace-nowrap">
            <span className="font-medium text-gray-600 dark:text-gray-300">{((page - 1) * pageSize) + 1}–{Math.min(page * pageSize, total)}</span>
            {' '}из{' '}
            <span className="font-medium text-gray-600 dark:text-gray-300">{total}</span>
          </p>

          <div className="flex items-center gap-1">
            <button
              onClick={() => onPageChange(page - 1)}
              disabled={page === 1}
              className={cn(
                'flex items-center justify-center w-8 h-8 rounded-lg text-sm transition-all duration-150',
                page === 1
                  ? 'text-gray-300 dark:text-gray-600 cursor-not-allowed'
                  : 'text-gray-500 dark:text-gray-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 hover:text-emerald-600 dark:hover:text-emerald-400'
              )}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            {getPageNumbers().map((p, i) =>
              p === '...' ? (
                <span key={`dots-${i}`} className="w-8 h-8 flex items-center justify-center text-gray-400 text-sm">
                  ···
                </span>
              ) : (
                <button
                  key={p}
                  onClick={() => onPageChange(p as number)}
                  className={cn(
                    'flex items-center justify-center w-8 h-8 rounded-lg text-sm font-medium transition-all duration-150',
                    p === page
                      ? 'bg-emerald-500 text-white shadow-sm shadow-emerald-500/30'
                      : 'text-gray-500 dark:text-gray-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 hover:text-emerald-600 dark:hover:text-emerald-400'
                  )}
                >
                  {p}
                </button>
              )
            )}

            <button
              onClick={() => onPageChange(page + 1)}
              disabled={page >= totalPages}
              className={cn(
                'flex items-center justify-center w-8 h-8 rounded-lg text-sm transition-all duration-150',
                page >= totalPages
                  ? 'text-gray-300 dark:text-gray-600 cursor-not-allowed'
                  : 'text-gray-500 dark:text-gray-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 hover:text-emerald-600 dark:hover:text-emerald-400'
              )}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
