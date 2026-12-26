import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import PageHeader from '@/components/PageHeader'
import { EmptyState, ErrorState, LoadingState } from '@/components/states'
import { Input } from '@/components/ui/input'
import { getKiotVietSales } from '@/lib/api/stock'
import type { KiotVietSalesItem } from '@/lib/api/types'
import { formatQuantity } from '@/lib/format'
import { isValidDay, isValidRange, KIOTVIET_DATE_PRESETS, type DateRange } from '@/lib/stockTime'
import DataList, { type Column } from '../DataList'
import DateRangeControl from '../reports/DateRangeControl'
import SyncStatus from './SyncStatus'

export default function KiotVietSalesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const from = searchParams.get('from')
  const to = searchParams.get('to')
  // Without dates in the URL the range stays "today", also past midnight.
  const range: DateRange = isValidDay(from) && isValidDay(to) ? { from, to } : KIOTVIET_DATE_PRESETS[0].range()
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

  const changeRange = (next: DateRange) =>
    setSearchParams(
      (current) => {
        const params = new URLSearchParams(current)
        params.set('from', next.from)
        params.set('to', next.to)
        return params
      },
      { replace: true },
    )

  const valid = isValidRange(range)
  const params = { ...range, q: urlQuery || undefined }
  const sales = useQuery({
    queryKey: ['stock', 'kiotviet', 'sales', params],
    queryFn: () => getKiotVietSales(params),
    enabled: valid,
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  })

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
        <DateRangeControl value={range} onChange={changeRange} presets={KIOTVIET_DATE_PRESETS} />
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

        {!valid ? (
          <p role="alert" className="text-sm text-destructive">
            Khoảng ngày không hợp lệ: ngày bắt đầu phải trước ngày kết thúc, tối đa 366 ngày.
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
