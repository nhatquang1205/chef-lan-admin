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
import { createShift, deleteShift, updateShift } from '@/lib/api/stock'
import type { ShiftRequest, ShiftResponse } from '@/lib/api/types'
import { useAuth } from '@/lib/auth/context'

const schema = z
  .object({
    name: z.string().trim().min(1, 'Vui lòng nhập tên ca.').max(200, 'Tối đa 200 ký tự.'),
    startTime: z.string().min(1, 'Vui lòng nhập giờ bắt đầu.'),
    endTime: z.string().min(1, 'Vui lòng nhập giờ kết thúc.'),
  })
  .refine((v) => !v.startTime || !v.endTime || v.endTime > v.startTime, {
    path: ['endTime'],
    message: 'Giờ kết thúc phải sau giờ bắt đầu.',
  })

type FormValues = z.infer<typeof schema>

const FIELDS = ['name', 'startTime', 'endTime'] as const

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  shift: ShiftResponse | null
}

export default function ShiftDialog({ open, onOpenChange, shift }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{shift ? 'Sửa ca' : 'Thêm ca'}</DialogTitle>
          <DialogDescription>Ca nằm trọn trong một ngày.</DialogDescription>
        </DialogHeader>
        {open && <ShiftForm shift={shift} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}

function ShiftForm({ shift, onDone }: { shift: ShiftResponse | null; onDone: () => void }) {
  const [deleting, setDeleting] = useState(false)
  const { user } = useAuth()
  const canDelete = user?.role === 'Admin'
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: shift?.name ?? '', startTime: shift?.startTime ?? '', endTime: shift?.endTime ?? '' },
  })

  const save = useMutation({
    mutationFn: (input: ShiftRequest) => (shift ? updateShift(shift.id, input) : createShift(input)),
  })

  const onSubmit = async (values: FormValues) => {
    try {
      await save.mutateAsync({ ...values, name: values.name.trim() })
    } catch (error) {
      const fields = fieldErrors(error)
      const invalid = FIELDS.filter((field) => fields[field])
      for (const field of invalid) setError(field, { message: fields[field] })
      if (invalid.length === 0) toast.error(messageFor(error))
      return
    }
    toast.success('Đã lưu')
    onDone()
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
      <div className="flex flex-col gap-2">
        <FieldLabel htmlFor="shift-name" required>
          Tên ca
        </FieldLabel>
        <Input id="shift-name" aria-invalid={!!errors.name} {...register('name')} />
        {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <FieldLabel htmlFor="shift-start" required>
            Bắt đầu
          </FieldLabel>
          <Input id="shift-start" type="time" aria-invalid={!!errors.startTime} {...register('startTime')} />
          {errors.startTime && <p className="text-sm text-destructive">{errors.startTime.message}</p>}
        </div>
        <div className="flex flex-col gap-2">
          <FieldLabel htmlFor="shift-end" required>
            Kết thúc
          </FieldLabel>
          <Input id="shift-end" type="time" aria-invalid={!!errors.endTime} {...register('endTime')} />
          {errors.endTime && <p className="text-sm text-destructive">{errors.endTime.message}</p>}
        </div>
      </div>

      <DialogFooter>
        {shift && canDelete && (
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
          {shift ? 'Lưu thay đổi' : 'Tạo ca'}
        </Button>
      </DialogFooter>

      {shift && canDelete && (
        <ConfirmDialog
          open={deleting}
          onOpenChange={setDeleting}
          title="Xoá ca"
          description={`Xoá ca ${shift.name}? Các ca bán hàng đã có vẫn giữ tên ca.`}
          confirmLabel="Xoá"
          destructive
          onConfirm={async () => {
            await deleteShift(shift.id)
            toast.success('Đã xoá ca')
            onDone()
          }}
        />
      )}
    </form>
  )
}
