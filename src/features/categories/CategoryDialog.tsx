import { useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { ImageOff, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import FieldLabel from '@/components/FieldLabel'
import ImageField from '@/components/ImageField'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { createCategory, updateCategory } from '@/lib/api/categories'
import { fieldErrors, messageFor } from '@/lib/api/errors'
import type { CategoryAdminResponse, CategoryRequest } from '@/lib/api/types'
import { uploadImage } from '@/lib/api/uploads'
import { imageUrlSchema } from '@/lib/imageUrl'

const schema = z.object({
  name: z.string().trim().min(1, 'Vui lòng nhập tên danh mục.').max(120, 'Tối đa 120 ký tự.'),
  description: z.string(),
  displayOrder: z
    .string()
    .trim()
    .refine((v) => v === '' || (/^\d+$/.test(v) && Number(v) <= 2147483647), 'Nhập số nguyên không âm hoặc để trống.'),
  active: z.boolean(),
  thumbnailUrl: imageUrlSchema,
})

type FormValues = z.infer<typeof schema>

function toValues(category?: CategoryAdminResponse | null): FormValues {
  return {
    name: category?.name ?? '',
    description: category?.description ?? '',
    displayOrder: category ? String(category.displayOrder) : '',
    active: category ? category.status === 'Active' : true,
    thumbnailUrl: category?.thumbnailUrl ?? '',
  }
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  category?: CategoryAdminResponse | null
}

export default function CategoryDialog({ open, onOpenChange, category }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{category ? 'Sửa danh mục' : 'Thêm danh mục'}</DialogTitle>
          <DialogDescription>
            {category ? `Đường dẫn: ${category.slug} (không đổi khi đổi tên).` : 'Đường dẫn được tạo tự động từ tên.'}
          </DialogDescription>
        </DialogHeader>
        {open && <CategoryForm category={category} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}

function CategoryForm({ category, onDone }: { category?: CategoryAdminResponse | null; onDone: () => void }) {
  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: toValues(category) })

  const [file, setFile] = useState<File | null>(null)

  const thumbnailUrl = useWatch({ control, name: 'thumbnailUrl' })

  const save = useMutation({
    mutationFn: (input: CategoryRequest) => (category ? updateCategory(category.id, input) : createCategory(input)),
  })

  const onSubmit = async (values: FormValues) => {
    try {
      const thumbnailUrl = file ? (await uploadImage(file)).url : values.thumbnailUrl.trim() || null
      const description = values.description.trim()
      await save.mutateAsync({
        name: values.name.trim(),
        description: description === '' ? null : description,
        thumbnailUrl,
        displayOrder: values.displayOrder.trim() === '' ? null : Number(values.displayOrder),
        status: values.active ? 'Active' : 'InActive',
      })
    } catch (error) {
      const fields = fieldErrors(error)
      let mapped = false
      for (const [key, message] of Object.entries(fields)) {
        if (key in toValues()) {
          setError(key as keyof FormValues, { message })
          mapped = true
        }
      }
      if (!mapped) toast.error(messageFor(error))
      return
    }
    toast.success('Đã lưu')
    onDone()
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
      <div className="flex flex-col gap-2">
        <FieldLabel htmlFor="category-name" required>Tên danh mục</FieldLabel>
        <Input id="category-name" aria-invalid={!!errors.name} {...register('name')} />
        {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
      </div>

      <div className="flex flex-col gap-2">
        <FieldLabel htmlFor="category-description">Mô tả</FieldLabel>
        <Textarea id="category-description" rows={3} {...register('description')} />
        {errors.description && <p className="text-sm text-destructive">{errors.description.message}</p>}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <FieldLabel htmlFor="category-order">Thứ tự hiển thị</FieldLabel>
          <Input
            id="category-order"
            inputMode="numeric"
            placeholder="Tự động"
            aria-invalid={!!errors.displayOrder}
            {...register('displayOrder')}
          />
          {errors.displayOrder && <p className="text-sm text-destructive">{errors.displayOrder.message}</p>}
        </div>
        <div className="flex flex-col gap-2">
          <FieldLabel htmlFor="category-active">Hiển thị trên trang web</FieldLabel>
          <div className="flex h-8 items-center">
            <Controller
              control={control}
              name="active"
              render={({ field }) => (
                <Switch id="category-active" checked={field.value} onCheckedChange={field.onChange} />
              )}
            />
          </div>
        </div>
      </div>

      <ImageField
        label="Ảnh danh mục"
        url={thumbnailUrl}
        urlInput={register('thumbnailUrl')}
        urlError={errors.thumbnailUrl?.message}
        onClearUrl={() => setValue('thumbnailUrl', '', { shouldDirty: true })}
        file={file}
        onFileChange={setFile}
        preview={(src) => (
          <div className="flex aspect-video w-40 items-center justify-center overflow-hidden rounded-lg border bg-muted text-muted-foreground">
            {src ? <img src={src} alt="Ảnh danh mục" className="size-full object-cover" /> : <ImageOff className="size-6" />}
          </div>
        )}
      />

      <DialogFooter>
        <Button type="button" variant="outline" disabled={save.isPending} onClick={onDone}>
          Hủy
        </Button>
        <Button type="submit" disabled={save.isPending}>
          {save.isPending && <Loader2 className="animate-spin" />}
          {category ? 'Lưu thay đổi' : 'Tạo danh mục'}
        </Button>
      </DialogFooter>
    </form>
  )
}
