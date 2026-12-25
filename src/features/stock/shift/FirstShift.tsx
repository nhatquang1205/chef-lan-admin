import { useMutation } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import QuantityInput from '@/components/QuantityInput'
import { EmptyState, ErrorState, LoadingState } from '@/components/states'
import { Button } from '@/components/ui/button'
import { messageFor } from '@/lib/api/errors'
import { invalidateStock, takeOver } from '@/lib/api/stock'
import type { TakeOverRequest } from '@/lib/api/types'
import ProductCell from '../ProductCell'
import ProductRows, { SearchBox } from './ProductRows'
import { buildRows, defaultShift, matches, productIdOfKey, rowKey } from './rows'
import ShiftSelect from './ShiftSelect'
import { useShifts, useTrackedProducts } from './useTrackedProducts'

interface FormValues {
  shiftId: number | null
  counts: Record<string, number | null>
}

export default function FirstShift() {
  const shifts = useShifts()
  const products = useTrackedProducts()
  const [search, setSearch] = useState('')
  const { control, handleSubmit } = useForm<FormValues>({ defaultValues: { shiftId: null, counts: {} } })
  const start = useMutation({ mutationFn: (input: TakeOverRequest) => takeOver(input) })

  if (shifts.isPending || products.isPending) return <LoadingState />
  if (shifts.isError) return <ErrorState error={shifts.error} onRetry={() => void shifts.refetch()} />
  if (products.isError) return <ErrorState error={products.error} onRetry={() => void products.refetch()} />
  if (shifts.data.length === 0) {
    return <EmptyState title="Chưa có ca làm nào" description="Người quản lý cần tạo ca trong mục Sản phẩm kho." />
  }

  const fallback = defaultShift(shifts.data)!.id
  const rows = buildRows([], products.data, true).filter((row) => matches(row, search))

  const onSubmit = async (values: FormValues) => {
    const counts = Object.entries(values.counts)
      .filter(([, quantity]) => quantity !== null && quantity !== undefined)
      .map(([key, quantity]) => ({ productId: productIdOfKey(key), quantity: quantity! }))
    try {
      await start.mutateAsync({ shiftId: values.shiftId ?? fallback, counts })
    } catch (error) {
      toast.error(messageFor(error))
      void invalidateStock()
      return
    }
    toast.success('Đã nhận ca')
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex max-w-2xl flex-col gap-4" noValidate>
      <div>
        <h2 className="text-lg font-semibold">Bắt đầu ca đầu tiên</h2>
        <p className="text-sm text-muted-foreground">
          Đếm hàng đang có trên quầy và nhập vào đây làm tồn đầu ca. Để trống nghĩa là 0.
        </p>
      </div>

      <Controller
        control={control}
        name="shiftId"
        render={({ field }) => (
          <ShiftSelect shifts={shifts.data} value={field.value ?? fallback} onChange={field.onChange} />
        )}
      />

      <SearchBox value={search} onChange={setSearch} />

      <ProductRows rows={rows}>
        {(row) => (
          <li className="flex items-center justify-between gap-3 rounded-lg border bg-card p-3">
            <ProductCell item={row} />
            <div className="w-24 shrink-0">
              <Controller
                control={control}
                name={`counts.${rowKey(row.productId)}`}
                render={({ field }) => (
                  <QuantityInput
                    aria-label={`Tồn đầu ca ${row.productName}`}
                    placeholder="0"
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
            </div>
          </li>
        )}
      </ProductRows>

      <Button type="submit" disabled={start.isPending}>
        {start.isPending && <Loader2 className="animate-spin" />}
        Nhận ca
      </Button>
    </form>
  )
}
