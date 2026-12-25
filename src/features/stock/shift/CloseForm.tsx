import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { Loader2, Plus, Trash2, TriangleAlert } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Controller, useFieldArray, useForm, useWatch, type Control, type FieldErrors } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import FieldLabel from '@/components/FieldLabel'
import ProductPicker from '@/components/ProductPicker'
import QuantityInput from '@/components/QuantityInput'
import { ErrorState, LoadingState } from '@/components/states'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { messageFor, missingCountCodes } from '@/lib/api/errors'
import { closeSession, invalidateStock } from '@/lib/api/stock'
import type { CloseSessionRequest, SessionResponse, WasteReason } from '@/lib/api/types'
import { WASTE_REASON_LABEL } from '@/lib/format'
import { useUnsavedChangesPrompt } from '@/lib/useUnsavedChangesPrompt'
import Difference from '../Difference'
import ProductCell from '../ProductCell'
import ProductRows, { SearchBox } from './ProductRows'
import { buildRows, matches, productIdOfKey, rowKey, type StockRow } from './rows'
import { usePendingBatches } from './usePendingBatches'
import { useTrackedProducts } from './useTrackedProducts'

const REASONS = Object.keys(WASTE_REASON_LABEL) as WasteReason[]

interface FormValues {
  rows: Record<string, { sold?: number | null; counted?: number | null }>
  waste: { productId: number | null; quantity: number | null; reason: WasteReason | null; note: string }[]
}

const buildSchema = (required: number[]) =>
  z
    .object({
      rows: z.record(z.string(), z.object({ sold: z.number().nullish(), counted: z.number().nullish() })),
      waste: z.array(
        z.object({
          productId: z.number().nullable(),
          quantity: z.number().nullable(),
          reason: z.enum(['Expired', 'Damaged', 'Other']).nullable(),
          note: z.string().max(500, 'Tối đa 500 ký tự.'),
        }),
      ),
    })
    .superRefine((values, ctx) => {
      const issue = (path: (string | number)[], message: string) => ctx.addIssue({ code: 'custom', path, message })
      for (const productId of required) {
        const counted = values.rows[rowKey(productId)]?.counted
        if (counted === null || counted === undefined) issue(['rows', rowKey(productId), 'counted'], 'Bắt buộc đếm.')
      }
      values.waste.forEach((entry, i) => {
        if (entry.productId === null) issue(['waste', i, 'productId'], 'Vui lòng chọn sản phẩm.')
        if (entry.quantity === null || entry.quantity < 1) issue(['waste', i, 'quantity'], 'Số lượng phải từ 1.')
        if (entry.reason === null) issue(['waste', i, 'reason'], 'Vui lòng chọn lý do.')
      })
    })

function toValues(session: SessionResponse): FormValues {
  const correcting = session.status === 'Closed'
  return {
    rows: Object.fromEntries(
      session.lines.map((line) => [
        rowKey(line.productId),
        { sold: correcting ? line.sold : null, counted: correcting ? (line.counted ?? null) : null },
      ]),
    ),
    waste: session.waste.map((w) => ({
      productId: w.productId,
      quantity: w.quantity,
      reason: w.reason,
      note: w.note ?? '',
    })),
  }
}

const isRequired = (row: StockRow) => !!row.line && (row.line.opening > 0 || row.line.produced > 0)

function CloseRow({ control, row }: { control: Control<FormValues>; row: StockRow }) {
  const key = rowKey(row.productId)
  const sold = useWatch({ control, name: `rows.${key}.sold` })
  const counted = useWatch({ control, name: `rows.${key}.counted` })
  const waste = useWatch({ control, name: 'waste' })
  const wasted = waste.reduce((sum, w) => (w.productId === row.productId ? sum + (w.quantity ?? 0) : sum), 0)

  const opening = row.line?.opening ?? 0
  const produced = row.line?.produced ?? 0
  const required = isRequired(row)
  const expected = opening + produced - (sold ?? 0) - wasted
  const active = (sold ?? 0) > 0 || wasted > 0 || (counted ?? null) !== null
  // As the backend does: an uncounted product that needs no count is 0.
  const final = counted ?? (!required && active ? 0 : null)

  return (
    <li
      className="flex flex-col gap-3 rounded-lg border bg-card p-3 text-sm has-aria-invalid:border-destructive md:flex-row md:items-start"
      data-product={row.productId}
    >
      <div className="flex min-w-0 items-start justify-between gap-2 md:flex-1 md:flex-col md:justify-start">
        <ProductCell item={row} />
        {required && <Badge variant="outline">Bắt buộc đếm</Badge>}
      </div>
      <dl className="grid grid-cols-2 gap-x-3 md:w-32 md:shrink-0">
        <div>
          <dt className="text-xs text-muted-foreground">Đầu ca</dt>
          <dd className="tabular-nums">{opening}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Nhập</dt>
          <dd className="tabular-nums">{produced}</dd>
        </div>
      </dl>
      <div className="grid grid-cols-2 gap-3 md:w-56 md:shrink-0">
        <Controller
          control={control}
          name={`rows.${key}.sold`}
          render={({ field }) => (
            <div className="flex flex-col gap-1">
              <FieldLabel htmlFor={`${key}-sold`}>Đã bán</FieldLabel>
              <QuantityInput id={`${key}-sold`} placeholder="0" value={field.value} onChange={field.onChange} />
            </div>
          )}
        />
        <Controller
          control={control}
          name={`rows.${key}.counted`}
          render={({ field, fieldState }) => (
            <div className="flex flex-col gap-1">
              <FieldLabel htmlFor={`${key}-counted`} required={required}>
                Đếm được
              </FieldLabel>
              <QuantityInput
                id={`${key}-counted`}
                ref={field.ref}
                value={field.value}
                onChange={field.onChange}
                aria-invalid={!!fieldState.error}
              />
              {fieldState.error && <p className="text-xs text-destructive">{fieldState.error.message}</p>}
            </div>
          )}
        />
      </div>
      <p className="flex gap-3 text-xs md:w-24 md:shrink-0 md:flex-col md:gap-1 md:pt-5">
        <span>
          Dự kiến <span className="tabular-nums">{expected}</span>
        </span>
        <span>
          Lệch <Difference value={final === null ? null : final - expected} />
        </span>
      </p>
    </li>
  )
}

interface Props {
  session: SessionResponse
  onDone: () => void
}

export default function CloseForm({ session, onDone }: Props) {
  const products = useTrackedProducts()
  const batches = usePendingBatches()
  const [showAll, setShowAll] = useState(false)
  const [search, setSearch] = useState('')
  const [initial] = useState(() => toValues(session))
  const correcting = session.status === 'Closed'

  const required = session.lines.filter((l) => l.opening > 0 || l.produced > 0).map((l) => l.productId)
  const requiredList = required.join(',')
  const resolver = useMemo(
    () => zodResolver(buildSchema(requiredList ? requiredList.split(',').map(Number) : [])),
    [requiredList],
  )

  const {
    control,
    handleSubmit,
    getValues,
    setError,
    formState: { errors, isDirty },
  } = useForm<FormValues>({ resolver, defaultValues: initial })
  const waste = useFieldArray({ control, name: 'waste' })
  const wasteValues = useWatch({ control, name: 'waste' })
  useUnsavedChangesPrompt(isDirty)

  const save = useMutation({ mutationFn: (input: CloseSessionRequest) => closeSession(session.id, input) })

  if (products.isPending) return <LoadingState />
  if (products.isError) return <ErrorState error={products.error} onRetry={() => void products.refetch()} />

  const entered = new Set([
    ...Object.entries(getValues('rows'))
      .filter(([, v]) => (v?.sold ?? null) !== null || (v?.counted ?? null) !== null)
      .map(([key]) => productIdOfKey(key)),
    ...wasteValues.flatMap((w) => (w.productId === null ? [] : [w.productId])),
  ])
  const rows = buildRows(session.lines, products.data, showAll, entered).filter(
    (row) => !showAll || matches(row, search),
  )
  const offList = session.lines.map((l) => ({
    id: l.productId,
    code: l.productCode,
    name: l.productName,
    unit: l.unit,
  }))

  const onSubmit = async (values: FormValues) => {
    const input: CloseSessionRequest = {
      lines: Object.entries(values.rows)
        .filter(([, v]) => (v?.sold ?? null) !== null || (v?.counted ?? null) !== null)
        .map(([key, v]) => ({ productId: productIdOfKey(key), sold: v.sold ?? 0, counted: v.counted ?? null })),
      waste: values.waste.map((w) => ({
        productId: w.productId!,
        quantity: w.quantity!,
        reason: w.reason!,
        note: w.note.trim() || null,
      })),
    }
    try {
      await save.mutateAsync(input)
    } catch (error) {
      const codes = missingCountCodes(error)
      setSearch('')
      for (const line of session.lines.filter((l) => codes.includes(l.productCode))) {
        setError(`rows.${rowKey(line.productId)}.counted`, { message: 'Bắt buộc đếm.' })
      }
      toast.error(messageFor(error))
      void invalidateStock()
      return
    }
    toast.success(correcting ? 'Đã lưu sửa kết ca' : 'Đã kết ca')
    onDone()
  }

  const onInvalid = (invalid: FieldErrors<FormValues>) => {
    // A search could be hiding the rows with errors.
    setSearch('')
    const missing = session.lines.filter((l) => invalid.rows?.[rowKey(l.productId)]).map((l) => l.productCode)
    if (missing.length > 0) toast.error(`Còn sản phẩm chưa đếm: ${missing.join(', ')}.`)
    else toast.error('Kiểm tra lại các dòng huỷ.')
  }

  return (
    <form onSubmit={handleSubmit(onSubmit, onInvalid)} className="flex max-w-4xl flex-col gap-4" noValidate>
      <h2 className="text-lg font-semibold">{correcting ? 'Sửa kết ca' : 'Kết ca'}</h2>

      {!correcting && (batches.data?.totalCount ?? 0) > 0 && (
        <p role="alert" className="flex gap-2 rounded-lg border border-destructive/50 p-3 text-sm text-destructive">
          <TriangleAlert className="size-4 shrink-0" />
          Còn {batches.data!.totalCount} mẻ bánh chờ duyệt. Duyệt hết trước khi kết ca.
        </p>
      )}

      <Label className="font-normal">
        <Checkbox checked={showAll} onCheckedChange={(v) => setShowAll(v === true)} />
        Hiện tất cả sản phẩm
      </Label>
      {showAll && <SearchBox value={search} onChange={setSearch} />}

      <ProductRows rows={rows}>{(row) => <CloseRow control={control} row={row} />}</ProductRows>

      <section className="flex flex-col gap-3">
        <h3 className="font-semibold">Hàng huỷ</h3>
        {waste.fields.map((item, i) => (
          <div key={item.id} className="grid gap-3 rounded-lg border bg-card p-3 sm:grid-cols-[2fr_6rem_8rem]">
            <div className="flex min-w-0 flex-col gap-1">
              <FieldLabel htmlFor={`waste-${i}-product`} required>
                Sản phẩm
              </FieldLabel>
              <Controller
                control={control}
                name={`waste.${i}.productId`}
                render={({ field }) => (
                  <ProductPicker
                    id={`waste-${i}-product`}
                    value={field.value}
                    onChange={field.onChange}
                    extra={offList}
                    invalid={!!errors.waste?.[i]?.productId}
                  />
                )}
              />
              <p className="text-xs text-destructive">{errors.waste?.[i]?.productId?.message}</p>
            </div>
            <div className="flex flex-col gap-1">
              <FieldLabel htmlFor={`waste-${i}-quantity`} required>
                Số lượng
              </FieldLabel>
              <Controller
                control={control}
                name={`waste.${i}.quantity`}
                render={({ field }) => (
                  <QuantityInput
                    id={`waste-${i}-quantity`}
                    value={field.value}
                    onChange={field.onChange}
                    aria-invalid={!!errors.waste?.[i]?.quantity}
                  />
                )}
              />
              <p className="text-xs text-destructive">{errors.waste?.[i]?.quantity?.message}</p>
            </div>
            <div className="flex flex-col gap-1">
              <FieldLabel htmlFor={`waste-${i}-reason`} required>
                Lý do
              </FieldLabel>
              <Controller
                control={control}
                name={`waste.${i}.reason`}
                render={({ field }) => (
                  <Select value={field.value ?? ''} onValueChange={field.onChange}>
                    <SelectTrigger
                      id={`waste-${i}-reason`}
                      className="w-full"
                      aria-invalid={!!errors.waste?.[i]?.reason}
                    >
                      <SelectValue placeholder="Chọn" />
                    </SelectTrigger>
                    <SelectContent>
                      {REASONS.map((reason) => (
                        <SelectItem key={reason} value={reason}>
                          {WASTE_REASON_LABEL[reason]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              <p className="text-xs text-destructive">{errors.waste?.[i]?.reason?.message}</p>
            </div>
            <div className="flex gap-2 sm:col-span-3">
              <Controller
                control={control}
                name={`waste.${i}.note`}
                render={({ field }) => <Input {...field} placeholder="Ghi chú" aria-label="Ghi chú" />}
              />
              <Button type="button" variant="outline" size="icon" aria-label="Xoá dòng huỷ" onClick={() => waste.remove(i)}>
                <Trash2 />
              </Button>
            </div>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          className="self-start"
          onClick={() => waste.append({ productId: null, quantity: null, reason: null, note: '' })}
        >
          <Plus data-icon="inline-start" />
          Thêm dòng huỷ
        </Button>
      </section>

      <div className="grid grid-cols-2 gap-2 sm:flex sm:justify-end">
        <Button type="button" variant="outline" disabled={save.isPending} onClick={onDone}>
          Hủy
        </Button>
        <Button type="submit" disabled={save.isPending}>
          {save.isPending && <Loader2 className="animate-spin" />}
          {correcting ? 'Lưu sửa kết ca' : 'Kết ca'}
        </Button>
      </div>
    </form>
  )
}
