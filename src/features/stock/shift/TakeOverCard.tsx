import { useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import ConfirmDialog from '@/components/ConfirmDialog'
import QuantityInput from '@/components/QuantityInput'
import { ErrorState, LoadingState } from '@/components/states'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { invalidateStock, takeOver } from '@/lib/api/stock'
import type { SessionResponse, ShiftResponse, TakeOverRequest } from '@/lib/api/types'
import { formatQuantity } from '@/lib/format'
import { shopToday } from '@/lib/stockTime'
import { cn } from '@/lib/utils'
import ProductRows, { RowProduct, SearchBox } from './ProductRows'
import { buildRows, defaultShift, matches, productIdOfKey, rowKey } from './rows'
import ShiftSelect from './ShiftSelect'
import { useShifts, useTrackedProducts } from './useTrackedProducts'

interface FormValues {
  shiftId: number | null
  counts: Record<string, number | null>
}

// The next session must come after the closed one: by date, then start time.
function shiftsAfter(session: SessionResponse, shifts: ShiftResponse[]): ShiftResponse[] {
  const today = shopToday()
  if (session.businessDate < today) return shifts
  if (session.businessDate > today) return []
  return shifts.filter((s) => s.id !== session.shiftId && s.startTime > session.shiftStartTime)
}

export default function TakeOverCard({ session }: { session: SessionResponse }) {
  const shifts = useShifts()
  const products = useTrackedProducts()
  const [showAll, setShowAll] = useState(false)
  const [search, setSearch] = useState('')
  const [confirming, setConfirming] = useState<TakeOverRequest | null>(null)
  const { control, handleSubmit, getValues } = useForm<FormValues>({ defaultValues: { shiftId: null, counts: {} } })
  const counts = useWatch({ control, name: 'counts' })
  const chosen = useWatch({ control, name: 'shiftId' })

  if (shifts.isPending || products.isPending) return <LoadingState />
  if (shifts.isError) return <ErrorState error={shifts.error} onRetry={() => void shifts.refetch()} />
  if (products.isError) return <ErrorState error={products.error} onRetry={() => void products.refetch()} />

  const allowed = shiftsAfter(session, shifts.data)
  const shiftId = allowed.find((s) => s.id === chosen)?.id ?? defaultShift(allowed)?.id

  const outgoing = new Map(session.lines.map((l) => [l.productId, l.counted ?? 0]))
  const differs = (productId: number, value: number | null | undefined) =>
    value !== null && value !== undefined && value !== (outgoing.get(productId) ?? 0)

  const entered = new Set(
    Object.entries(getValues('counts'))
      .filter(([, value]) => (value ?? null) !== null)
      .map(([key]) => productIdOfKey(key)),
  )
  const rows = buildRows(session.lines, products.data, showAll, entered).filter(
    (row) => !showAll || matches(row, search),
  )
  const differing = Object.entries(counts).filter(([key, value]) => differs(productIdOfKey(key), value)).length

  const onSubmit = (values: FormValues) => {
    if (!shiftId) return
    setConfirming({
      shiftId,
      counts: Object.entries(values.counts)
        .filter(([, quantity]) => (quantity ?? null) !== null)
        .map(([key, quantity]) => ({ productId: productIdOfKey(key), quantity: quantity! })),
    })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Nhận ca</CardTitle>
      </CardHeader>
      <CardContent>
        {allowed.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Không còn ca nào sau ca này trong hôm nay. Có thể nhận ca vào ngày mai.
          </p>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
            <Controller
              control={control}
              name="shiftId"
              render={({ field }) => <ShiftSelect shifts={allowed} value={shiftId} onChange={field.onChange} />}
            />
            <p className="text-sm text-muted-foreground">
              Đếm lại hàng. Để trống = đồng ý với số của ca trước, chỉ nhập khi số bạn đếm khác.
            </p>
            <Label className="font-normal">
              <Checkbox checked={showAll} onCheckedChange={(v) => setShowAll(v === true)} />
              Hiện tất cả sản phẩm
            </Label>
            {showAll && <SearchBox value={search} onChange={setSearch} />}

            <ProductRows rows={rows}>
              {(row) => {
                const before = outgoing.get(row.productId) ?? 0
                return (
                  <li
                    className={cn(
                      'flex items-center justify-between gap-3 rounded-lg border bg-card p-3 text-sm',
                      differs(row.productId, counts[rowKey(row.productId)]) && 'border-amber-500 bg-amber-50',
                    )}
                  >
                    <RowProduct row={row} />
                    <div className="flex shrink-0 items-center gap-2">
                      <p className="text-right text-xs text-muted-foreground">
                        Ca trước
                        <span className="block text-base font-medium text-foreground tabular-nums">{formatQuantity(before)}</span>
                      </p>
                      <div className="w-20">
                        <Controller
                          control={control}
                          name={`counts.${rowKey(row.productId)}`}
                          render={({ field }) => (
                            <QuantityInput
                              aria-label={`Số đếm ${row.productName}`}
                              placeholder={formatQuantity(before)}
                              value={field.value}
                              onChange={field.onChange}
                            />
                          )}
                        />
                      </div>
                    </div>
                  </li>
                )
              }}
            </ProductRows>

            <Button type="submit">Nhận ca</Button>
          </form>
        )}
      </CardContent>

      <ConfirmDialog
        open={!!confirming}
        onOpenChange={(open) => !open && setConfirming(null)}
        title="Nhận ca"
        description={
          differing > 0
            ? `Có ${differing} sản phẩm khác số của ca trước. Sau khi nhận ca, ca trước không sửa được nữa.`
            : 'Đồng ý với toàn bộ số của ca trước. Sau khi nhận ca, ca trước không sửa được nữa.'
        }
        confirmLabel="Nhận ca"
        onConfirm={async () => {
          try {
            await takeOver(confirming!)
          } catch (error) {
            void invalidateStock()
            throw error
          }
          toast.success('Đã nhận ca')
        }}
      />
    </Card>
  )
}
