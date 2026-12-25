import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { EmptyState, ErrorState, LoadingState } from '@/components/states'
import { getSummaryReport } from '@/lib/api/stock'
import type { SummaryReportResponse } from '@/lib/api/types'
import type { DateRange } from '@/lib/stockTime'
import DataList, { type Column } from '../DataList'
import Difference from '../Difference'

type Item = SummaryReportResponse['items'][number]

export default function SummaryTab({ range }: { range: DateRange }) {
  const report = useQuery({
    queryKey: ['stock', 'reports', 'summary', range],
    queryFn: () => getSummaryReport(range),
    placeholderData: keepPreviousData,
  })

  if (report.isPending) return <LoadingState />
  if (report.isError) return <ErrorState error={report.error} onRetry={() => void report.refetch()} />

  const { items, sessionCount } = report.data
  const total = (key: 'produced' | 'sold' | 'waste' | 'variance') => items.reduce((sum, i) => sum + i[key], 0)

  const columns: Column<Item>[] = [
    { header: 'Mã', cell: (i) => i.productCode },
    { header: 'Sản phẩm', title: true, cell: (i) => i.productName },
    { header: 'Đơn vị', cell: (i) => i.unit },
    { header: 'Nhập', numeric: true, cell: (i) => i.produced, footer: total('produced') },
    { header: 'Bán', numeric: true, cell: (i) => i.sold, footer: total('sold') },
    { header: 'Huỷ', numeric: true, cell: (i) => i.waste, footer: total('waste') },
    {
      header: 'Lệch',
      numeric: true,
      cell: (i) => <Difference value={i.variance} />,
      footer: <Difference value={total('variance')} />,
    },
  ]

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">{sessionCount} ca đã bàn giao trong khoảng ngày này.</p>
      {items.length === 0 ? (
        <EmptyState title="Không có số liệu" description="Chỉ tính các ca đã bàn giao." />
      ) : (
        <DataList columns={columns} rows={items} rowKey={(i) => i.productId} dimmed={report.isPlaceholderData} />
      )}
    </div>
  )
}
