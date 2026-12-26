import { Check, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import QuantityInput from '@/components/QuantityInput'
import { ErrorState, LoadingState } from '@/components/states'
import { Button } from '@/components/ui/button'
import { messageFor } from '@/lib/api/errors'
import { approveBatch, invalidateStock } from '@/lib/api/stock'
import type { BatchResponse } from '@/lib/api/types'
import { formatQuantity } from '@/lib/format'
import { formatShopTime } from '@/lib/stockTime'
import ProductCell from '../ProductCell'
import { usePendingBatches } from './usePendingBatches'

function PendingBatch({ batch }: { batch: BatchResponse }) {
  const [other, setOther] = useState(false)
  const [quantity, setQuantity] = useState<number | null>(null)
  const [pending, setPending] = useState(false)

  const approve = async (approved?: number) => {
    setPending(true)
    try {
      await approveBatch(batch.id, approved)
      toast.success('Đã duyệt mẻ')
    } catch (error) {
      toast.error(messageFor(error))
      void invalidateStock()
    } finally {
      setPending(false)
    }
  }

  return (
    <li className="flex flex-col gap-3 rounded-lg border bg-card p-3 text-sm">
      <div className="flex items-start justify-between gap-3">
        <ProductCell item={batch} />
        <p className="text-xl font-semibold tabular-nums">{formatQuantity(batch.quantity)}</p>
      </div>
      <p className="text-xs text-muted-foreground">
        {batch.enteredByName} · {formatShopTime(batch.enteredAt)}
        {batch.note && <span className="block whitespace-pre-line">{batch.note}</span>}
      </p>
      {other ? (
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (quantity !== null) void approve(quantity)
          }}
        >
          <QuantityInput
            autoFocus
            aria-label="Số lượng thực nhận"
            placeholder="Số thực nhận"
            value={quantity}
            onChange={setQuantity}
          />
          <Button type="submit" disabled={pending || quantity === null}>
            {pending && <Loader2 className="animate-spin" />}
            Duyệt
          </Button>
          <Button type="button" variant="outline" disabled={pending} onClick={() => setOther(false)}>
            Hủy
          </Button>
        </form>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <Button disabled={pending} onClick={() => void approve()}>
            {pending ? <Loader2 className="animate-spin" /> : <Check />}
            Duyệt
          </Button>
          <Button variant="outline" disabled={pending} onClick={() => setOther(true)}>
            Số khác
          </Button>
        </div>
      )}
    </li>
  )
}

export default function PendingBatches() {
  const batches = usePendingBatches()

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">Mẻ chờ duyệt</h2>
      {batches.isPending ? (
        <LoadingState rows={2} />
      ) : batches.isError && !batches.data ? (
        <ErrorState error={batches.error} onRetry={() => void batches.refetch()} />
      ) : batches.data?.items.length === 0 ? (
        <p className="text-sm text-muted-foreground">Không có mẻ nào chờ duyệt</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {batches.data?.items.map((batch) => (
            <PendingBatch key={batch.id} batch={batch} />
          ))}
        </ul>
      )}
    </section>
  )
}
