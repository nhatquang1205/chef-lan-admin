import { useQuery } from '@tanstack/react-query'
import { EmptyState, ErrorState, LoadingState } from '@/components/states'
import { getCurrentStock } from '@/lib/api/stock'
import type { CurrentStockResponse } from '@/lib/api/types'
import { formatQuantity } from '@/lib/format'
import { formatDay } from '@/lib/stockTime'
import DataList, { type Column } from '../DataList'

const COLUMNS: Column<CurrentStockResponse['items'][number]>[] = [
  { header: 'Sản phẩm', title: true, cell: (i) => i.productName },
  { header: 'Mã', cell: (i) => i.productCode },
  { header: 'Đơn vị', cell: (i) => i.unit },
  { header: 'Số lượng', numeric: true, cell: (i) => formatQuantity(i.quantity) },
]

function basisLine(stock: CurrentStockResponse) {
  if (stock.basis === 'None') return 'Chưa có ca nào'
  const session = `Theo ca ${stock.shiftName} ${formatDay(stock.businessDate!)}`
  return stock.basis === 'Open'
    ? `${session}, đang mở: tồn đầu ca + mẻ đã duyệt`
    : `${session}, đã kết ca, chờ nhận ca: số đếm`
}

export default function CurrentStockTab() {
  const stock = useQuery({ queryKey: ['stock', 'reports', 'current'], queryFn: getCurrentStock })

  if (stock.isPending) return <LoadingState />
  if (stock.isError) return <ErrorState error={stock.error} onRetry={() => void stock.refetch()} />

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">{basisLine(stock.data)}</p>
      {stock.data.items.length === 0 ? (
        <EmptyState title="Không có hàng tồn" />
      ) : (
        <DataList columns={COLUMNS} rows={stock.data.items} rowKey={(i) => i.productId} />
      )}
    </div>
  )
}
