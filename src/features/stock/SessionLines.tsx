import type { SessionLineResponse } from '@/lib/api/types'
import { formatQuantity } from '@/lib/format'
import DataList, { type Column } from './DataList'
import Difference from './Difference'
import ProductCell from './ProductCell'

const COLUMNS: Column<SessionLineResponse>[] = [
  { header: 'Sản phẩm', title: true, cell: (l) => <ProductCell item={l} /> },
  { header: 'Đầu ca', numeric: true, cell: (l) => formatQuantity(l.opening) },
  { header: 'Nhập', numeric: true, cell: (l) => formatQuantity(l.produced) },
  { header: 'Bán', numeric: true, cell: (l) => formatQuantity(l.sold) },
  { header: 'Huỷ', numeric: true, cell: (l) => formatQuantity(l.waste) },
  { header: 'Dự kiến', numeric: true, cell: (l) => formatQuantity(l.expected) },
  { header: 'Đếm (ca này)', numeric: true, cell: (l) => (l.counted == null ? '—' : formatQuantity(l.counted)) },
  { header: 'Đếm (ca sau)', numeric: true, cell: (l) => (l.handoverCounted == null ? '—' : formatQuantity(l.handoverCounted)) },
  { header: 'Lệch', numeric: true, cell: (l) => <Difference value={l.variance} /> },
]

// An open session knows nothing of sales and counts yet.
const OPEN_COLUMNS = COLUMNS.slice(0, 3)

export default function SessionLines({ lines, open }: { lines: SessionLineResponse[]; open?: boolean }) {
  if (lines.length === 0) return <p className="text-sm text-muted-foreground">Không có sản phẩm nào.</p>
  return <DataList columns={open ? OPEN_COLUMNS : COLUMNS} rows={lines} rowKey={(l) => l.productId} />
}
