import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router'
import { EmptyState, ErrorState, LoadingState } from '@/components/states'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { getDifferencesReport } from '@/lib/api/stock'
import type { DifferenceResponse, DifferenceType } from '@/lib/api/types'
import { DIFFERENCE_TYPE_LABEL, formatQuantity } from '@/lib/format'
import { formatDay, type DateRange } from '@/lib/stockTime'
import DataList, { type Column } from '../DataList'
import Difference from '../Difference'
import ProductCell from '../ProductCell'

const ALL = 'all'
const TYPES = Object.keys(DIFFERENCE_TYPE_LABEL) as DifferenceType[]

const COLUMNS: Column<DifferenceResponse>[] = [
  {
    header: 'Ngày',
    cell: (d) => (
      <Link className="whitespace-nowrap underline" to={`/stock/reports/sessions/${d.sessionId}`}>
        {formatDay(d.businessDate)}
      </Link>
    ),
  },
  { header: 'Ca', cell: (d) => d.shiftName },
  { header: 'Loại', cell: (d) => <Badge variant="outline">{DIFFERENCE_TYPE_LABEL[d.type]}</Badge> },
  { header: 'Sản phẩm', title: true, cell: (d) => <ProductCell item={d} /> },
  { header: 'Số ghi nhận', numeric: true, cell: (d) => formatQuantity(d.entered) },
  { header: 'Số thực tế', numeric: true, cell: (d) => formatQuantity(d.actual) },
  { header: 'Lệch', numeric: true, cell: (d) => <Difference value={d.difference} /> },
  { header: 'Người nhập', cell: (d) => d.enteredByName || '—' },
  { header: 'Người duyệt', cell: (d) => d.approvedByName ?? '—' },
  { header: 'Ghi chú', cell: (d) => d.note || '—' },
]

export default function DifferencesTab({ range }: { range: DateRange }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const type = TYPES.find((t) => t === searchParams.get('type'))

  const report = useQuery({
    queryKey: ['stock', 'reports', 'differences', range, type ?? ALL],
    queryFn: () => getDifferencesReport({ ...range, type }),
    placeholderData: keepPreviousData,
  })

  const setType = (value: string) =>
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (value === ALL) next.delete('type')
        else next.set('type', value)
        return next
      },
      { replace: true },
    )

  return (
    <div className="flex flex-col gap-3">
      <Select value={type ?? ALL} onValueChange={setType}>
        <SelectTrigger aria-label="Loại chênh lệch" className="w-full sm:w-52">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>Mọi loại chênh lệch</SelectItem>
          {TYPES.map((value) => (
            <SelectItem key={value} value={value}>
              {DIFFERENCE_TYPE_LABEL[value]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {report.isPending ? (
        <LoadingState />
      ) : report.isError ? (
        <ErrorState error={report.error} onRetry={() => void report.refetch()} />
      ) : report.data.length === 0 ? (
        <EmptyState title="Không có chênh lệch" />
      ) : (
        <DataList
          columns={COLUMNS}
          rows={report.data}
          rowKey={(d) => report.data.indexOf(d)}
          dimmed={report.isPlaceholderData}
        />
      )}
    </div>
  )
}
