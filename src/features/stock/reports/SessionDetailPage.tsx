import { useQuery } from '@tanstack/react-query'
import { useParams } from 'react-router'
import PageHeader from '@/components/PageHeader'
import { ErrorState, LoadingState } from '@/components/states'
import { Badge } from '@/components/ui/badge'
import { getSession } from '@/lib/api/stock'
import type { BatchResponse, WasteEntryResponse } from '@/lib/api/types'
import { formatQuantity, SESSION_STATUS_LABEL, WASTE_REASON_LABEL } from '@/lib/format'
import { formatDay, formatShopTime } from '@/lib/stockTime'
import DataList, { type Column } from '../DataList'
import ProductCell from '../ProductCell'
import SessionLines from '../SessionLines'

const BATCH_COLUMNS: Column<BatchResponse>[] = [
  { header: 'Sản phẩm', title: true, cell: (b) => <ProductCell item={b} /> },
  { header: 'Số thợ nhập', numeric: true, cell: (b) => formatQuantity(b.quantity) },
  { header: 'Số duyệt', numeric: true, cell: (b) => (b.approvedQuantity == null ? '—' : formatQuantity(b.approvedQuantity)) },
  { header: 'Thợ bánh', cell: (b) => b.enteredByName },
  { header: 'Người duyệt', cell: (b) => b.approvedByName },
  { header: 'Lúc duyệt', cell: (b) => (b.approvedAt ? formatShopTime(b.approvedAt) : '—') },
]

const WASTE_COLUMNS: Column<WasteEntryResponse>[] = [
  { header: 'Sản phẩm', title: true, cell: (w) => <ProductCell item={w} /> },
  { header: 'Số lượng', numeric: true, cell: (w) => formatQuantity(w.quantity) },
  { header: 'Lý do', cell: (w) => WASTE_REASON_LABEL[w.reason] },
  { header: 'Ghi chú', cell: (w) => w.note || '—' },
]

const who = (name: string | null | undefined, at: string | null | undefined) =>
  name && at ? `${name}, ${formatShopTime(at)}` : '—'

export default function SessionDetailPage() {
  const id = Number(useParams().id)
  const query = useQuery({ queryKey: ['stock', 'session', id], queryFn: () => getSession(id) })
  const breadcrumb = [{ label: 'Báo cáo kho', to: '/stock/reports?tab=sessions' }, { label: 'Chi tiết ca' }]

  if (query.isPending || query.isError) {
    return (
      <>
        <PageHeader title="Chi tiết ca" breadcrumb={breadcrumb} />
        {query.isError ? <ErrorState error={query.error} onRetry={() => void query.refetch()} /> : <LoadingState />}
      </>
    )
  }

  const session = query.data

  return (
    <>
      <PageHeader title={`${session.shiftName} · ${formatDay(session.businessDate)}`} breadcrumb={breadcrumb} />
      <div className="flex flex-col gap-6">
        <dl className="grid gap-2 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-muted-foreground">Trạng thái</dt>
            <dd>
              <Badge variant="secondary">{SESSION_STATUS_LABEL[session.status]}</Badge>
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Mở ca</dt>
            <dd>{who(session.openedByName, session.openedAt)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Kết ca</dt>
            <dd>{who(session.closedByName, session.closedAt)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Nhận bàn giao</dt>
            <dd>{who(session.lockedByName, session.lockedAt)}</dd>
          </div>
        </dl>

        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">Sản phẩm trong ca</h2>
          <SessionLines lines={session.lines} />
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">Mẻ bánh</h2>
          {session.batches.length === 0 ? (
            <p className="text-sm text-muted-foreground">Không có mẻ bánh nào.</p>
          ) : (
            <DataList columns={BATCH_COLUMNS} rows={session.batches} rowKey={(b) => b.id} />
          )}
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">Hàng huỷ</h2>
          {session.waste.length === 0 ? (
            <p className="text-sm text-muted-foreground">Không có hàng huỷ.</p>
          ) : (
            <DataList columns={WASTE_COLUMNS} rows={session.waste} rowKey={(w) => w.id} />
          )}
        </section>
      </div>
    </>
  )
}
