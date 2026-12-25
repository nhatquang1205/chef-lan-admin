import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { Loader2, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import ConfirmDialog from '@/components/ConfirmDialog'
import FieldLabel from '@/components/FieldLabel'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { fieldErrors, messageFor } from '@/lib/api/errors'
import { createProductCategory, deleteProductCategory, updateProductCategory } from '@/lib/api/stock'
import type { ProductCategoryRequest, ProductCategoryResponse } from '@/lib/api/types'

const schema = z.object({
  name: z.string().trim().min(1, 'Vui lòng nhập tên danh mục.').max(200, 'Tối đa 200 ký tự.'),
  sortOrder: z
    .string()
    .trim()
    .refine((v) => v === '' || /^\d{1,9}$/.test(v), 'Nhập số nguyên không âm.'),
})

type FormValues = z.infer<typeof schema>

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  category: ProductCategoryResponse | null
}

export default function ProductCategoryDialog({ open, onOpenChange, category }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{category ? 'Sửa danh mục' : 'Thêm danh mục'}</DialogTitle>
          <DialogDescription>Số thứ tự nhỏ hơn hiển thị trước.</DialogDescription>
        </DialogHeader>
        {open && <CategoryForm category={category} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}

function CategoryForm({ category, onDone }: { category: ProductCategoryResponse | null; onDone: () => void }) {
  const [deleting, setDeleting] = useState(false)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: category?.name ?? '', sortOrder: category ? String(category.sortOrder) : '' },
  })

  const save = useMutation({
    mutationFn: (input: ProductCategoryRequest) =>
      category ? updateProductCategory(category.id, input) : createProductCategory(input),
  })

  const onSubmit = async (values: FormValues) => {
    try {
      await save.mutateAsync({ name: values.name.trim(), sortOrder: Number(values.sortOrder) })
    } catch (error) {
      const fields = fieldErrors(error)
      if (fields.name) setError('name', { message: fields.name })
      if (fields.sortOrder) setError('sortOrder', { message: fields.sortOrder })
      if (!fields.name && !fields.sortOrder) toast.error(messageFor(error))
      return
    }
    toast.success('Đã lưu')
    onDone()
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
      <div className="flex flex-col gap-2">
        <FieldLabel htmlFor="product-category-name" required>
          Tên danh mục
        </FieldLabel>
        <Input id="product-category-name" aria-invalid={!!errors.name} {...register('name')} />
        {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
      </div>
      <div className="flex flex-col gap-2">
        <FieldLabel htmlFor="product-category-order">Thứ tự</FieldLabel>
        <Input
          id="product-category-order"
          inputMode="numeric"
          placeholder="0"
          aria-invalid={!!errors.sortOrder}
          {...register('sortOrder')}
        />
        {errors.sortOrder && <p className="text-sm text-destructive">{errors.sortOrder.message}</p>}
      </div>

      <DialogFooter>
        {category && (
          <Button type="button" variant="destructive" className="sm:mr-auto" onClick={() => setDeleting(true)}>
            <Trash2 data-icon="inline-start" />
            Xoá
          </Button>
        )}
        <Button type="button" variant="outline" disabled={save.isPending} onClick={onDone}>
          Hủy
        </Button>
        <Button type="submit" disabled={save.isPending}>
          {save.isPending && <Loader2 className="animate-spin" />}
          {category ? 'Lưu thay đổi' : 'Tạo danh mục'}
        </Button>
      </DialogFooter>

      {category && (
        <ConfirmDialog
          open={deleting}
          onOpenChange={setDeleting}
          title="Xoá danh mục"
          description={`Xoá danh mục ${category.name}?`}
          confirmLabel="Xoá"
          destructive
          onConfirm={async () => {
            await deleteProductCategory(category.id)
            toast.success('Đã xoá danh mục')
            onDone()
          }}
        />
      )}
    </form>
  )
}
