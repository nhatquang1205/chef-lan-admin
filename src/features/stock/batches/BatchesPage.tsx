import { zodResolver } from '@hookform/resolvers/zod'
import { useInfiniteQuery, useMutation } from '@tanstack/react-query'
import { Loader2, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import ConfirmDialog from '@/components/ConfirmDialog'
import PageHeader from '@/components/PageHeader'
import { EmptyState, ErrorState, LoadingState } from '@/components/states'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { messageFor } from '@/lib/api/errors'
import { createBatch, deleteBatch, listBatches } from '@/lib/api/stock'
import type { BatchResponse } from '@/lib/api/types'
import { useAuth } from '@/lib/auth/context'
import { BATCH_STATUS_LABEL, formatQuantity } from '@/lib/format'
import { formatShopTime } from '@/lib/stockTime'
import { cn } from '@/lib/utils'
import DataList, { type Column } from '../DataList'
import ProductCell from '../ProductCell'
import BatchDialog from './BatchDialog'
import BatchFields from './BatchFields'
import { batchSchema, EMPTY_BATCH, toBatchRequest, type BatchValues } from './batchSchema'

const PAGE_SIZE = 50

function NewBatchCard() {
  const form = useForm<BatchValues>({ resolver: zodResolver(batchSchema), defaultValues: EMPTY_BATCH })
  const create = useMutation({ mutationFn: (values: BatchValues) => createBatch(toBatchRequest(values)) })

  const onSubmit = async (values: BatchValues) => {
    try {
      await create.mutateAsync(values)
    } catch (error) {
      toast.error(messageFor(error))
      return
    }
    toast.success('Đã nhập mẻ, chờ người bán duyệt')
    form.reset(EMPTY_BATCH)
  }

  return (
    <Card className="mb-6 max-w-lg">
      <CardHeader>
        <CardTitle>Nhập mẻ bánh</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
          <BatchFields form={form} idPrefix="new-batch" />
          <Button type="submit" disabled={create.isPending}>
            {create.isPending && <Loader2 className="animate-spin" />}
            Nhập mẻ
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

export default function BatchesPage() {
  const { user } = useAuth()
  const [mine, setMine] = useState(true)
  const [editing, setEditing] = useState<BatchResponse | null>(null)
  const [deleting, setDeleting] = useState<BatchResponse | null>(null)

  const batches = useInfiniteQuery({
    queryKey: ['stock', 'batches', { mine }],
    queryFn: ({ pageParam }) => listBatches({ mine, page: pageParam, pageSize: PAGE_SIZE }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasNext ? last.page + 1 : undefined),
  })
  const items = batches.data?.pages.flatMap((page) => page.items) ?? []

  const canEdit = (batch: BatchResponse) =>
    batch.status === 'Pending' && (user?.role === 'Admin' || batch.enteredByUserId === user?.id)

  const columns: Column<BatchResponse>[] = [
    { header: 'Sản phẩm', title: true, cell: (b) => <ProductCell item={b} /> },
    { header: 'Số lượng', numeric: true, cell: (b) => formatQuantity(b.quantity) },
    { header: 'Ghi chú', cell: (b) => <span className="whitespace-pre-line">{b.note || '—'}</span> },
    {
      header: 'Người nhập',
      cell: (b) => (
        <>
          {b.enteredByName}
          <p className="text-xs text-muted-foreground">{formatShopTime(b.enteredAt)}</p>
        </>
      ),
    },
    {
      header: 'Trạng thái',
      cell: (b) => (
        <div className="flex flex-col items-start gap-1">
          <Badge variant={b.status === 'Pending' ? 'secondary' : 'default'}>{BATCH_STATUS_LABEL[b.status]}</Badge>
          {b.status === 'Approved' && (
            <span className="text-xs">
              <span className={cn(b.approvedQuantity !== b.quantity && 'font-semibold text-destructive')}>
                Duyệt: {b.approvedQuantity == null ? '—' : formatQuantity(b.approvedQuantity)}
              </span>{' '}
              <span className="text-muted-foreground">({b.approvedByName})</span>
            </span>
          )}
        </div>
      ),
    },
    {
      header: 'Thao tác',
      cell: (b) =>
        canEdit(b) ? (
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setEditing(b)}>
              <Pencil data-icon="inline-start" />
              Sửa
            </Button>
            <Button variant="destructive" size="sm" onClick={() => setDeleting(b)}>
              <Trash2 data-icon="inline-start" />
              Xoá
            </Button>
          </div>
        ) : (
          '—'
        ),
    },
  ]

  return (
    <>
      <PageHeader title="Mẻ bánh" />
      <NewBatchCard />

      <Tabs value={mine ? 'mine' : 'all'} onValueChange={(v) => setMine(v === 'mine')} className="mb-3">
        <TabsList>
          <TabsTrigger value="mine">Của tôi</TabsTrigger>
          <TabsTrigger value="all">Tất cả</TabsTrigger>
        </TabsList>
      </Tabs>

      {batches.isPending ? (
        <LoadingState />
      ) : batches.isError && !batches.data ? (
        <ErrorState error={batches.error} onRetry={() => void batches.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState title="Chưa có mẻ bánh nào" />
      ) : (
        <div className="flex flex-col gap-3">
          <DataList columns={columns} rows={items} rowKey={(b) => b.id} />
          {batches.hasNextPage && (
            <Button
              variant="outline"
              className="self-center"
              disabled={batches.isFetchingNextPage}
              onClick={() => void batches.fetchNextPage()}
            >
              {batches.isFetchingNextPage && <Loader2 className="animate-spin" />}
              Tải thêm
            </Button>
          )}
        </div>
      )}

      <BatchDialog batch={editing} onClose={() => setEditing(null)} />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Xoá mẻ bánh"
        description={deleting && `Xoá mẻ ${formatQuantity(deleting.quantity)} ${deleting.unit} ${deleting.productName}?`}
        confirmLabel="Xoá"
        destructive
        onConfirm={async () => {
          await deleteBatch(deleting!.id)
          toast.success('Đã xoá mẻ')
        }}
      />
    </>
  )
}
