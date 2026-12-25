import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { messageFor } from '@/lib/api/errors'
import { invalidateStock, updateBatch } from '@/lib/api/stock'
import type { BatchResponse } from '@/lib/api/types'
import BatchFields from './BatchFields'
import { batchSchema, toBatchRequest, type BatchValues } from './batchSchema'

interface Props {
  batch: BatchResponse | null
  onClose: () => void
}

export default function BatchDialog({ batch, onClose }: Props) {
  return (
    <Dialog open={!!batch} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Sửa mẻ bánh</DialogTitle>
          <DialogDescription>Chỉ sửa được khi mẻ chưa được duyệt.</DialogDescription>
        </DialogHeader>
        {batch && <EditForm batch={batch} onDone={onClose} />}
      </DialogContent>
    </Dialog>
  )
}

function EditForm({ batch, onDone }: { batch: BatchResponse; onDone: () => void }) {
  const form = useForm<BatchValues>({
    resolver: zodResolver(batchSchema),
    defaultValues: { productId: batch.productId, quantity: batch.quantity, note: batch.note ?? '' },
  })
  const save = useMutation({ mutationFn: (values: BatchValues) => updateBatch(batch.id, toBatchRequest(values)) })

  const onSubmit = async (values: BatchValues) => {
    try {
      await save.mutateAsync(values)
    } catch (error) {
      toast.error(messageFor(error))
      void invalidateStock()
      return
    }
    toast.success('Đã lưu')
    onDone()
  }

  const current = { id: batch.productId, code: batch.productCode, name: batch.productName, unit: batch.unit }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
      <BatchFields form={form} idPrefix="edit-batch" extra={[current]} />
      <DialogFooter>
        <Button type="button" variant="outline" disabled={save.isPending} onClick={onDone}>
          Hủy
        </Button>
        <Button type="submit" disabled={save.isPending}>
          {save.isPending && <Loader2 className="animate-spin" />}
          Lưu thay đổi
        </Button>
      </DialogFooter>
    </form>
  )
}
