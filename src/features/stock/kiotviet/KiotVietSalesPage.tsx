import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import PageHeader from '@/components/PageHeader'
import { EmptyState, ErrorState, LoadingState } from '@/components/states'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { getKiotVietSales, listProductCategories } from '@/lib/api/stock'
import type { KiotVietSalesItem } from '@/lib/api/types'
import { formatQuantity } from '@/lib/format'
import {
  formatDay,
  isValidDay,
  isValidRange,
  isValidTime,
  KIOTVIET_DATE_PRESETS,
  type DateRange,
} from '@/lib/stockTime'
import DataList, { type Column } from '../DataList'
import DateRangeControl from '../reports/DateRangeControl'
import SyncStatus from './SyncStatus'
import TimeFilter from './TimeFilter'

const ALL = 'all'
const UNCATEGORIZED = 'none'

export default function KiotVietSalesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const from = searchParams.get('from')
  const to = searchParams.get('to')
  // Without dates in the URL the range stays "today", also past midnight.
  const range: DateRange = isValidDay(from) && isValidDay(to) ? { from, to } : KIOTVIET_DATE_PRESETS[0].range()
  const fromTimeParam = searchParams.get('fromTime')
  const toTimeParam = searchParams.get('toTime')
  const fromTime = isValidTime(fromTimeParam) ? fromTimeParam : undefined
  const toTime = isValidTime(toTimeParam) ? toTimeParam : undefined
  const categoryParam = searchParams.get('category')
  const uncategorized = categoryParam === UNCATEGORIZED
  const categoryNumber = Number(categoryParam)
  const categoryId = Number.isInteger(categoryNumber) && categoryNumber > 0 ? categoryNumber : undefined
  const urlQuery = searchParams.get('q') ?? ''
  const [searchText, setSearchText] = useState(urlQuery)

  const [syncedQuery, setSyncedQuery] = useState(urlQuery)
  if (syncedQuery !== urlQuery) {
    setSyncedQuery(urlQuery)
    setSearchText(urlQuery)
  }

  useEffect(() => {
    const trimmed = searchText.trim()
    if (trimmed === urlQuery) return
    const timer = setTimeout(() => {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current)
          if (trimmed) next.set('q', trimmed)
          else next.delete('q')
          return next
        },
        { replace: true },
      )
    }, 300)
    return () => clearTimeout(timer)
  }, [searchText, urlQuery, setSearchParams])

  function update(changes: Record<string, string | undefined>) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        for (const [key, value] of Object.entries(changes)) {
          if (value) next.set(key, value)
          else next.delete(key)
        }
        return next
      },
      { replace: true },
    )
  }

  const changeRange = (next: DateRange) => update({ from: next.from, to: next.to })

  const validRange = isValidRange(range)
  // On one day the span must not be empty; a missing start is 00:00.
  const validTimes = range.from !== range.to || !toTime || (fromTime ?? '00:00') < toTime
  const valid = validRange && validTimes
  const params = {
    ...range,
    fromTime,
    toTime,
    categoryId,
    uncategorized: uncategorized || undefined,
    q: urlQuery || undefined,
  }
  const sales = useQuery({
    queryKey: ['stock', 'kiotviet', 'sales', params],
    queryFn: () => getKiotVietSales(params),
    enabled: valid,
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  })
  const categories = useQuery({ queryKey: ['stock', 'categories'], queryFn: listProductCategories })

  const columns: Column<KiotVietSalesItem>[] = [
    { header: 'Mã KiotViet', cell: (i) => i.kiotVietCode },
    { header: 'Sản phẩm', title: true, cell: (i) => i.name },
    {
      header: 'Danh mục',
      cell: (i) =>
        i.productId === null ? (
          <span className="text-muted-foreground">Chưa có trong danh mục</span>
        ) : (
          (i.categoryName ?? 'Không có danh mục')
        ),
    },
    {
      header: 'Số lượng',
      numeric: true,
      cell: (i) => formatQuantity(i.quantity),
      footer: sales.data && formatQuantity(sales.data.totalQuantity),
    },
  ]

  return (
    <>
      <PageHeader title="Bán hàng KiotViet" />
      <div className="flex flex-col gap-3">
        {sales.data && <SyncStatus sync={sales.data.sync} />}
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <DateRangeControl value={range} onChange={changeRange} presets={KIOTVIET_DATE_PRESETS} />
          <div className="flex flex-wrap items-center gap-2">
            <TimeFilter label="Từ giờ" value={fromTime} onChange={(value) => update({ fromTime: value })} />
            <TimeFilter label="Đến giờ" value={toTime} onChange={(value) => update({ toTime: value })} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              className="pl-8"
              placeholder="Mã, tên sản phẩm…"
              aria-label="Tìm sản phẩm"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />
          </div>
          <Select
            value={uncategorized ? UNCATEGORIZED : categoryId ? String(categoryId) : ALL}
            onValueChange={(v) => update({ category: v === ALL ? undefined : v })}
          >
            <SelectTrigger aria-label="Danh mục" className="w-full sm:w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Tất cả danh mục</SelectItem>
              {categories.data?.map((category) => (
                <SelectItem key={category.id} value={String(category.id)}>
                  {category.name}
                </SelectItem>
              ))}
              <SelectItem value={UNCATEGORIZED}>Chưa có trong danh mục</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {valid && (fromTime || toTime) && (
          <p className="text-sm text-muted-foreground">
            Từ {fromTime ?? '00:00'} {formatDay(range.from)} đến {toTime ?? 'hết ngày'} {formatDay(range.to)}
          </p>
        )}

        {!valid ? (
          <p role="alert" className="text-sm text-destructive">
            {validRange
              ? 'Khoảng giờ không hợp lệ: trong cùng một ngày, giờ bắt đầu phải trước giờ kết thúc.'
              : 'Khoảng ngày không hợp lệ: ngày bắt đầu phải trước ngày kết thúc, tối đa 366 ngày.'}
          </p>
        ) : sales.isPending ? (
          <LoadingState />
        ) : sales.isError && !sales.data ? (
          <ErrorState error={sales.error} onRetry={() => void sales.refetch()} />
        ) : sales.data.items.length === 0 ? (
          <EmptyState title="Không có sản phẩm bán ra trong khoảng này" />
        ) : (
          <DataList
            columns={columns}
            rows={sales.data.items}
            rowKey={(i) => i.kiotVietCode}
            dimmed={sales.isPlaceholderData}
          />
        )}
      </div>
    </>
  )
}
