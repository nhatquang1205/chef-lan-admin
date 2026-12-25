import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Loader2, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import ConfirmDialog from '@/components/ConfirmDialog'
import FieldLabel from '@/components/FieldLabel'
import ImageField from '@/components/ImageField'
import ProductThumb from '@/components/ProductThumb'
import VndInput from '@/components/VndInput'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { fieldErrors, messageFor } from '@/lib/api/errors'
import {
  createProduct,
  deleteProduct,
  listProductCategories,
  listProductUnits,
  updateProduct,
} from '@/lib/api/stock'
import type { ProductRequest, ProductResponse } from '@/lib/api/types'
import { uploadImage } from '@/lib/api/uploads'
import { imageUrlSchema } from '@/lib/imageUrl'

const NONE = 'none'

const schema = z.object({
  code: z
    .string()
    .trim()
    .refine((v) => v === '' || /^[A-Za-z0-9._-]{1,40}$/.test(v), 'Tối đa 40 ký tự: chữ không dấu, số, ".", "_", "-".'),
  name: z.string().trim().min(1, 'Vui lòng nhập tên sản phẩm.').max(200, 'Tối đa 200 ký tự.'),
  unit: z.string().trim().min(1, 'Vui lòng nhập đơn vị.').max(30, 'Tối đa 30 ký tự.'),
  categoryId: z.number().nullable(),
  salePriceVnd: z
    .number()
    .nullable()
    .refine((v): boolean => v !== null, 'Vui lòng nhập giá bán.'),
  shelfLifeDays: z
    .string()
    .trim()
    .refine((v) => v === '' || (/^\d{1,5}$/.test(v) && Number(v) > 0), 'Nhập số ngày nguyên dương hoặc để trống.'),
  trackStock: z.boolean(),
  imageUrl: imageUrlSchema,
})

type FormValues = z.infer<typeof schema>

function toValues(product?: ProductResponse | null): FormValues {
  return {
    code: product?.code ?? '',
    name: product?.name ?? '',
    unit: product?.unit ?? '',
    categoryId: product?.category?.id ?? null,
    salePriceVnd: product?.salePriceVnd ?? null,
    shelfLifeDays: product?.shelfLifeDays ? String(product.shelfLifeDays) : '',
    trackStock: product?.trackStock ?? true,
    imageUrl: product?.imageUrl ?? '',
  }
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  product: ProductResponse | null
}

export default function ProductDialog({ open, onOpenChange, product }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{product ? 'Sửa sản phẩm' : 'Thêm sản phẩm'}</DialogTitle>
          <DialogDescription>Sản phẩm dùng cho mẻ bánh và kiểm kho.</DialogDescription>
        </DialogHeader>
        {open && <ProductForm product={product} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}

function ProductForm({ product, onDone }: { product: ProductResponse | null; onDone: () => void }) {
  const [deleting, setDeleting] = useState(false)
  const categories = useQuery({ queryKey: ['stock', 'categories'], queryFn: listProductCategories })
  const units = useQuery({ queryKey: ['stock', 'units'], queryFn: listProductUnits })
  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: toValues(product) })
  const [file, setFile] = useState<File | null>(null)
  const imageUrl = useWatch({ control, name: 'imageUrl' })

  const save = useMutation({
    mutationFn: (input: ProductRequest) => (product ? updateProduct(product.id, input) : createProduct(input)),
  })

  const onSubmit = async (values: FormValues) => {
    try {
      const uploadedUrl = file ? (await uploadImage(file)).url : values.imageUrl.trim() || null
      await save.mutateAsync({
        code: values.code.trim() || null,
        name: values.name.trim(),
        unit: values.unit.trim(),
        categoryId: values.categoryId,
        salePriceVnd: values.salePriceVnd!,
        shelfLifeDays: values.shelfLifeDays.trim() === '' ? null : Number(values.shelfLifeDays),
        trackStock: values.trackStock,
        imageUrl: uploadedUrl,
      })
    } catch (error) {
      let mapped = false
      for (const [key, message] of Object.entries(fieldErrors(error))) {
        if (key in toValues()) {
          setError(key as keyof FormValues, { message })
          mapped = true
        }
      }
      if (!mapped) toast.error(messageFor(error))
      return
    }
    toast.success(product ? 'Đã lưu' : 'Đã thêm sản phẩm')
    onDone()
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
      <div className="flex flex-col gap-2">
        <FieldLabel htmlFor="product-name" required>
          Tên sản phẩm
        </FieldLabel>
        <Input id="product-name" aria-invalid={!!errors.name} {...register('name')} />
        {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <FieldLabel htmlFor="product-code">Mã sản phẩm</FieldLabel>
          <Input
            id="product-code"
            autoComplete="off"
            placeholder={product ? 'Để trống để giữ mã cũ' : 'Để trống để tự sinh mã'}
            aria-invalid={!!errors.code}
            {...register('code')}
          />
          {errors.code && <p className="text-sm text-destructive">{errors.code.message}</p>}
        </div>
        <div className="flex flex-col gap-2">
          <FieldLabel htmlFor="product-unit" required>
            Đơn vị
          </FieldLabel>
          <Input
            id="product-unit"
            list="product-units"
            autoComplete="off"
            aria-invalid={!!errors.unit}
            {...register('unit')}
          />
          <datalist id="product-units">
            {units.data?.map((unit) => (
              <option key={unit} value={unit} />
            ))}
          </datalist>
          {errors.unit && <p className="text-sm text-destructive">{errors.unit.message}</p>}
        </div>
        <div className="flex flex-col gap-2">
          <FieldLabel htmlFor="product-category">Danh mục</FieldLabel>
          <Controller
            control={control}
            name="categoryId"
            render={({ field }) => (
              <Select
                value={field.value ? String(field.value) : NONE}
                // Radix reports '' while the categories are still loading.
                onValueChange={(v) => v && field.onChange(v === NONE ? null : Number(v))}
              >
                <SelectTrigger id="product-category" className="w-full" aria-invalid={!!errors.categoryId}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>Không có danh mục</SelectItem>
                  {categories.data?.map((category) => (
                    <SelectItem key={category.id} value={String(category.id)}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          {errors.categoryId && <p className="text-sm text-destructive">{errors.categoryId.message}</p>}
        </div>
        <div className="flex flex-col gap-2">
          <FieldLabel htmlFor="product-price" required>
            Giá bán
          </FieldLabel>
          <Controller
            control={control}
            name="salePriceVnd"
            render={({ field }) => (
              <VndInput
                id="product-price"
                value={field.value}
                onChange={field.onChange}
                aria-invalid={!!errors.salePriceVnd}
              />
            )}
          />
          {errors.salePriceVnd && <p className="text-sm text-destructive">{errors.salePriceVnd.message}</p>}
        </div>
        <div className="flex flex-col gap-2">
          <FieldLabel htmlFor="product-shelf">Hạn dùng (ngày)</FieldLabel>
          <Input
            id="product-shelf"
            inputMode="numeric"
            aria-invalid={!!errors.shelfLifeDays}
            {...register('shelfLifeDays')}
          />
          {errors.shelfLifeDays && <p className="text-sm text-destructive">{errors.shelfLifeDays.message}</p>}
        </div>
        <div className="flex flex-col gap-2">
          <FieldLabel htmlFor="product-track">Quản lý số lượng tồn</FieldLabel>
          <div className="flex h-8 items-center">
            <Controller
              control={control}
              name="trackStock"
              render={({ field }) => (
                <Switch id="product-track" checked={field.value} onCheckedChange={field.onChange} />
              )}
            />
          </div>
        </div>
      </div>

      <ImageField
        label="Ảnh sản phẩm"
        url={imageUrl}
        urlInput={register('imageUrl')}
        urlError={errors.imageUrl?.message}
        onClearUrl={() => setValue('imageUrl', '', { shouldDirty: true })}
        file={file}
        onFileChange={setFile}
        preview={(src) => <ProductThumb url={src} alt="Ảnh sản phẩm" className="size-32" />}
      />

      <DialogFooter>
        {product && (
          <Button type="button" variant="destructive" className="sm:mr-auto" disabled={isSubmitting} onClick={() => setDeleting(true)}>
            <Trash2 data-icon="inline-start" />
            Xoá
          </Button>
        )}
        <Button type="button" variant="outline" disabled={isSubmitting} onClick={onDone}>
          Hủy
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="animate-spin" />}
          {product ? 'Lưu thay đổi' : 'Tạo sản phẩm'}
        </Button>
      </DialogFooter>

      {product && (
        <ConfirmDialog
          open={deleting}
          onOpenChange={setDeleting}
          title="Xoá sản phẩm"
          description={`Xoá sản phẩm ${product.name}?`}
          confirmLabel="Xoá"
          destructive
          onConfirm={async () => {
            await deleteProduct(product.id)
            toast.success('Đã xoá sản phẩm')
            onDone()
          }}
        />
      )}
    </form>
  )
}
