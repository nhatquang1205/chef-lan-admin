import { z } from 'zod'
import type { BatchRequest } from '@/lib/api/types'

export const batchSchema = z.object({
  productId: z
    .number()
    .nullable()
    .refine((v): boolean => v !== null, 'Vui lòng chọn sản phẩm.'),
  quantity: z
    .number()
    .nullable()
    .refine((v): boolean => v !== null && v >= 1, 'Số lượng phải từ 1.'),
  note: z.string().max(500, 'Tối đa 500 ký tự.'),
})

export type BatchValues = z.infer<typeof batchSchema>

export const EMPTY_BATCH: BatchValues = { productId: null, quantity: null, note: '' }

// Only call with values that passed batchSchema.
export const toBatchRequest = (values: BatchValues): BatchRequest => ({
  productId: values.productId!,
  quantity: values.quantity!,
  note: values.note.trim() || null,
})
