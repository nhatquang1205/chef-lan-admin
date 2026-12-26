import { TriangleAlert } from 'lucide-react'
import type { KiotVietSync } from '@/lib/api/types'
import { formatShopTime } from '@/lib/stockTime'

// `short` is the close form's version: it only speaks up when the numbers cannot be relied on.
export default function SyncStatus({ sync, short }: { sync: KiotVietSync; short?: boolean }) {
  if (!sync.enabled) return <p className="text-sm text-muted-foreground">Chưa bật đồng bộ KiotViet</p>

  if (sync.failing) {
    return (
      <p role="alert" className="flex gap-2 rounded-lg border border-amber-500 bg-amber-50 p-3 text-sm text-amber-800">
        <TriangleAlert className="size-4 shrink-0" />
        <span>
          Đồng bộ KiotViet đang lỗi, số liệu có thể chưa đầy đủ
          {!short && (
            <span className="block">
              {sync.lastSuccessAt
                ? `Lần cập nhật thành công gần nhất: ${formatShopTime(sync.lastSuccessAt)}`
                : 'Chưa cập nhật thành công lần nào'}
            </span>
          )}
        </span>
      </p>
    )
  }

  if (short) return null

  return (
    <p className="text-sm text-muted-foreground">
      {sync.lastSuccessAt
        ? `Cập nhật lúc ${formatShopTime(sync.lastSuccessAt).slice(0, 5)}`
        : 'Đang chờ lần đồng bộ đầu tiên'}
    </p>
  )
}
