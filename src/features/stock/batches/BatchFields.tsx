import { Controller, type UseFormReturn } from 'react-hook-form'
import FieldLabel from '@/components/FieldLabel'
import ProductPicker, { type PickerProduct } from '@/components/ProductPicker'
import QuantityInput from '@/components/QuantityInput'
import { Textarea } from '@/components/ui/textarea'
import type { BatchValues } from './batchSchema'

interface Props {
  form: UseFormReturn<BatchValues>
  idPrefix: string
  extra?: PickerProduct[]
}

export default function BatchFields({ form, idPrefix, extra }: Props) {
  const {
    control,
    register,
    formState: { errors },
  } = form

  return (
    <>
      <div className="flex min-w-0 flex-col gap-2">
        <FieldLabel htmlFor={`${idPrefix}-product`} required>
          Sản phẩm
        </FieldLabel>
        <Controller
          control={control}
          name="productId"
          render={({ field }) => (
            <ProductPicker
              id={`${idPrefix}-product`}
              value={field.value}
              onChange={field.onChange}
              extra={extra}
              invalid={!!errors.productId}
            />
          )}
        />
        {errors.productId && <p className="text-sm text-destructive">{errors.productId.message}</p>}
      </div>

      <div className="flex flex-col gap-2">
        <FieldLabel htmlFor={`${idPrefix}-quantity`} required>
          Số lượng
        </FieldLabel>
        <Controller
          control={control}
          name="quantity"
          render={({ field }) => (
            <QuantityInput
              id={`${idPrefix}-quantity`}
              value={field.value}
              onChange={field.onChange}
              aria-invalid={!!errors.quantity}
            />
          )}
        />
        {errors.quantity && <p className="text-sm text-destructive">{errors.quantity.message}</p>}
      </div>

      <div className="flex flex-col gap-2">
        <FieldLabel htmlFor={`${idPrefix}-note`}>Ghi chú</FieldLabel>
        <Textarea id={`${idPrefix}-note`} rows={2} aria-invalid={!!errors.note} {...register('note')} />
        {errors.note && <p className="text-sm text-destructive">{errors.note.message}</p>}
      </div>
    </>
  )
}
