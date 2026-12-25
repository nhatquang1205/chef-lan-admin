import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { EmptyState, ErrorState, LoadingState } from '@/components/states'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { listSessions } from '@/lib/api/stock'
import type { SessionSummaryResponse } from '@/lib/api/types'
import { SESSION_STATUS_LABEL } from '@/lib/format'
import { formatDay, type DateRange } from '@/lib/stockTime'
import DataList, { type Column } from '../DataList'

const PAGE_SIZE = 20

const COLUMNS: Column<SessionSummaryResponse>[] = [
  {
    header: 'Ngày',
    title: true,
    cell: (s) => (
      <Link className="whitespace-nowrap underline" to={`/stock/reports/sessions/${s.id}`}>
        {formatDay(s.businessDate)}
      </Link>
    ),
  },
  { header: 'Ca', cell: (s) => s.shiftName },
  { header: 'Trạng thái', cell: (s) => <Badge variant="secondary">{SESSION_STATUS_LABEL[s.status]}</Badge> },
  { header: 'Mở bởi', cell: (s) => s.openedByName },
  { header: 'Kết ca bởi', cell: (s) => s.closedByName ?? '—' },
  { header: 'Nhận ca bởi', cell: (s) => s.lockedByName ?? '—' },
  { header: 'Số dòng lệch', numeric: true, cell: (s) => s.varianceLineCount },
]

export default function SessionsTab({ range }: { range: DateRange }) {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const requested = Number(searchParams.get('page'))
  const page = Number.isInteger(requested) && requested > 1 ? requested : 1
  const params = { ...range, page, pageSize: PAGE_SIZE }

  const sessions = useQuery({
    queryKey: ['stock', 'sessions', params],
    queryFn: () => listSessions(params),
    placeholderData: keepPreviousData,
  })

  const goTo = (next: number) =>
    setSearchParams(
      (current) => {
        const search = new URLSearchParams(current)
        search.set('page', String(next))
        return search
      },
      { replace: true },
    )

  if (sessions.isPending) return <LoadingState />
  if (sessions.isError) return <ErrorState error={sessions.error} onRetry={() => void sessions.refetch()} />

  const data = sessions.data
  if (data.items.length === 0) return <EmptyState title="Không có ca nào trong khoảng ngày này" />

  return (
    <div className="flex flex-col gap-4">
      <DataList
        columns={COLUMNS}
        rows={data.items}
        rowKey={(s) => s.id}
        onRowClick={(s) => void navigate(`/stock/reports/sessions/${s.id}`)}
        dimmed={sessions.isPlaceholderData}
      />
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          Trang {data.page} / {Math.max(data.totalPages, 1)} · {data.totalCount} ca
        </p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" disabled={!data.hasPrevious} onClick={() => goTo(data.page - 1)}>
            <ChevronLeft data-icon="inline-start" />
            Trước
          </Button>
          <Button variant="outline" size="sm" disabled={!data.hasNext} onClick={() => goTo(data.page + 1)}>
            Sau
            <ChevronRight data-icon="inline-end" />
          </Button>
        </div>
      </div>
    </div>
  )
}
