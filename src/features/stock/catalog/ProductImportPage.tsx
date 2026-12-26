import { useMutation } from '@tanstack/react-query'
import { FileUp, Loader2, Search } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import ConfirmDialog from '@/components/ConfirmDialog'
import PageHeader from '@/components/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ApiError } from '@/lib/api/client'
import { importRowMessage, messageFor } from '@/lib/api/errors'
import { applyProductImport, previewProductImport } from '@/lib/api/stock'
import type {
  ProductImportAction,
  ProductImportChange,
  ProductImportPreview,
  ProductImportRow,
} from '@/lib/api/types'
import { formatVnd } from '@/lib/format'
import DataList, { type Column } from '../DataList'
import { fold } from '../shift/rows'

const MAX_FILE_BYTES = 5 * 1024 * 1024

const ACTION_LABEL: Record<ProductImportAction, string> = {
  Create: 'Mới',
  Update: 'Cập nhật',
  Unchanged: 'Không đổi',
  Error: 'Lỗi',
}

const ACTION_VARIANT: Record<ProductImportAction, 'default' | 'secondary' | 'outline' | 'destructive'> = {
  Create: 'default',
  Update: 'secondary',
  Unchanged: 'outline',
  Error: 'destructive',
}

const CHANGE_LABEL: Record<ProductImportChange, string> = {
  name: 'Tên',
  category: 'Danh mục',
  salePrice: 'Giá bán',
}

type ActionFilter = 'changes' | 'all' | ProductImportAction

const COLUMNS: Column<ProductImportRow>[] = [
  { header: 'Dòng', cell: (r) => r.rowNumber },
  { header: 'Mã KiotViet', cell: (r) => <span className="font-mono text-xs">{r.kiotVietCode ?? '—'}</span> },
  { header: 'Mã', cell: (r) => <span className="font-mono text-xs">{r.code ?? '—'}</span> },
  {
    header: 'Tên',
    title: true,
    cell: (r) => <div className="min-w-40 break-words whitespace-normal">{r.name ?? '(không có tên)'}</div>,
  },
  { header: 'Nhóm', cell: (r) => <div className="whitespace-normal">{r.group ?? '—'}</div> },
  { header: 'Giá bán', numeric: true, cell: (r) => (r.salePriceVnd === null ? '—' : formatVnd(r.salePriceVnd)) },
  {
    header: 'Kết quả',
    cell: (r) => (
      <div className="flex flex-col items-start gap-1 whitespace-normal">
        <Badge variant={ACTION_VARIANT[r.action]}>{ACTION_LABEL[r.action]}</Badge>
        {r.changes.length > 0 && (
          <span className="text-xs text-muted-foreground">{r.changes.map((c) => CHANGE_LABEL[c]).join(', ')}</span>
        )}
        {r.error && <span className="text-xs text-destructive">{importRowMessage(r.error)}</span>}
      </div>
    ),
  },
]

export default function ProductImportPage() {
  const navigate = useNavigate()
  const [file, setFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const [tracked, setTracked] = useState<Set<string>>(new Set())
  const [filter, setFilter] = useState<ActionFilter>('changes')
  const [search, setSearch] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const preview = useMutation({ mutationFn: previewProductImport })
  const data = preview.data

  function onFile(next: File | undefined) {
    if (!next) return
    preview.reset()
    setFile(next)
    setFilter('changes')
    setSearch('')
    if (next.size > MAX_FILE_BYTES) {
      setFileError(messageFor(new ApiError(400, { code: 'stock.import_too_large' })))
      return
    }
    setFileError(null)
    preview.mutate(next, {
      onSuccess: (result) => setTracked(new Set(result.groups.filter((g) => g.trackStock).map((g) => g.name))),
    })
  }

  async function apply() {
    if (!file || !data) return
    try {
      const result = await applyProductImport(
        file,
        data.groups.filter((g) => tracked.has(g.name)).map((g) => g.name),
      )
      toast.success(
        `Đã tạo ${result.created}, cập nhật ${result.updated} sản phẩm (${result.categoriesCreated} danh mục mới)`,
      )
      void navigate('/stock/catalog')
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 409) throw error
      toast.error('Dữ liệu vừa thay đổi, chưa nhập gì. Hãy kiểm tra lại bản xem trước rồi nhập lại.')
      // Keeps the user's ticks: it is the same file.
      preview.mutate(file)
    }
  }

  const error = fileError ?? (preview.isError ? messageFor(preview.error) : null)
  const tracking = data ? trackingChanges(data.rows, tracked) : null
  // A row that only changes tracking is still "Unchanged" in the preview, but applying writes it.
  const updates = data && tracking ? data.counts.update + tracking.trackingOnly : 0
  const total = data ? data.counts.create + updates : 0

  const picker = (label: string, variant: 'default' | 'outline') => (
    <Button variant={variant} asChild>
      <label className="cursor-pointer">
        <FileUp data-icon="inline-start" />
        {label}
        <input
          type="file"
          accept=".xlsx"
          className="sr-only"
          onChange={(e) => {
            onFile(e.target.files?.[0])
            e.target.value = ''
          }}
        />
      </label>
    </Button>
  )

  return (
    <>
      <PageHeader
        title="Nhập sản phẩm từ KiotViet"
        description="Xem trước rồi mới lưu: chọn file chưa thay đổi gì trong danh mục."
        breadcrumb={[{ label: 'Sản phẩm', to: '/stock/catalog' }, { label: 'Nhập từ KiotViet' }]}
      />

      <div className="flex flex-col gap-4">
        <Card>
          <CardContent className="flex flex-col gap-3">
            {!data && (
              <p className="text-sm text-muted-foreground">
                Trên KiotViet (giao diện tiếng Anh), xuất danh sách hàng hóa ra file Excel (.xlsx), tối đa 5 MB, rồi
                chọn file đó ở đây.
              </p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3">
              {file && <p className="min-w-0 text-sm font-medium break-all">{file.name}</p>}
              <div className="flex flex-wrap gap-2">
                {picker(file ? 'Chọn file khác' : 'Chọn file .xlsx', file ? 'outline' : 'default')}
                {data && (
                  <Button disabled={total === 0} onClick={() => setConfirmOpen(true)}>
                    Nhập {total} sản phẩm
                  </Button>
                )}
              </div>
            </div>
            {preview.isPending && (
              <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" />
                Đang đọc file…
              </p>
            )}
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            {data && (
              <div className="flex flex-wrap gap-2">
                {(['Create', 'Update', 'Unchanged', 'Error'] as const).map((action) => (
                  <Badge key={action} variant={ACTION_VARIANT[action]}>
                    {ACTION_LABEL[action]}: {data.counts[action.toLowerCase() as keyof ProductImportPreview['counts']]}
                  </Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {data && (
          <>
            {data.groups.length > 0 && tracking && (
              <Groups groups={data.groups} tracked={tracked} tracking={tracking} onChange={setTracked} />
            )}
            <Rows rows={data.rows} filter={filter} onFilter={setFilter} search={search} onSearch={setSearch} />
            {data.notInFile.length > 0 && <NotInFile products={data.notInFile} />}
          </>
        )}
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Nhập sản phẩm?"
        description={
          data &&
          `Sẽ tạo ${data.counts.create} sản phẩm mới và cập nhật ${updates} sản phẩm đã có.` +
            (data.counts.error > 0 ? ` ${data.counts.error} dòng lỗi sẽ bị bỏ qua.` : '')
        }
        confirmLabel="Nhập"
        onConfirm={apply}
      />
    </>
  )
}

// How many existing products would have tracking turned on or off with these ticks.
function trackingChanges(rows: ProductImportRow[], tracked: Set<string>) {
  // The API matches group names without case.
  const ticked = new Set([...tracked].map((name) => name.toLowerCase()))
  const result = { on: 0, off: 0, trackingOnly: 0 }
  for (const row of rows) {
    if (row.trackStock === null || row.group === null) continue
    const next = ticked.has(row.group.toLowerCase())
    if (next === row.trackStock) continue
    if (next) result.on++
    else result.off++
    if (row.action === 'Unchanged') result.trackingOnly++
  }
  return result
}

interface GroupsProps {
  groups: ProductImportPreview['groups']
  tracked: Set<string>
  tracking: ReturnType<typeof trackingChanges>
  onChange: (tracked: Set<string>) => void
}

function Groups({ groups, tracked, tracking, onChange }: GroupsProps) {
  const toggle = (name: string, checked: boolean) => {
    const next = new Set(tracked)
    if (checked) next.add(name)
    else next.delete(name)
    onChange(next)
  }

  return (
    <Card>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-medium">Quản lý tồn theo nhóm hàng ({groups.length} nhóm)</h2>
            <p className="text-sm text-muted-foreground">
              Áp dụng cho mọi sản phẩm trong file, cả mới và đã có: chọn nhóm là bật quản lý tồn, bỏ chọn là tắt.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => onChange(new Set(groups.map((g) => g.name)))}>
              Chọn tất cả
            </Button>
            <Button variant="outline" onClick={() => onChange(new Set())}>
              Bỏ chọn tất cả
            </Button>
          </div>
        </div>
        {(tracking.on > 0 || tracking.off > 0) && (
          <div role="status" className="text-sm font-medium">
            {tracking.on > 0 && <p>{tracking.on} sản phẩm sẽ bật quản lý tồn</p>}
            {tracking.off > 0 && <p>{tracking.off} sản phẩm sẽ tắt quản lý tồn</p>}
          </div>
        )}
        <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {groups.map((group) => (
            <li key={group.name}>
              <label className="flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm">
                <Checkbox
                  aria-label={`Quản lý tồn: ${group.name}`}
                  checked={tracked.has(group.name)}
                  onCheckedChange={(checked) => toggle(group.name, checked === true)}
                />
                <span className="min-w-0 flex-1 break-words">
                  {group.name}
                  <span className="text-muted-foreground"> · {group.rowCount} dòng</span>
                </span>
                {group.categoryId === null && <Badge variant="outline">Danh mục mới</Badge>}
              </label>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}

interface RowsProps {
  rows: ProductImportRow[]
  filter: ActionFilter
  onFilter: (filter: ActionFilter) => void
  search: string
  onSearch: (search: string) => void
}

function Rows({ rows, filter, onFilter, search, onSearch }: RowsProps) {
  const needle = fold(search.trim())
  const shown = rows.filter(
    (r) =>
      (filter === 'all' || (filter === 'changes' ? r.action !== 'Unchanged' : r.action === filter)) &&
      fold(`${r.kiotVietCode ?? ''} ${r.code ?? ''} ${r.name ?? ''}`).includes(needle),
  )

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-8"
            placeholder="Mã, tên sản phẩm…"
            aria-label="Tìm trong file"
            value={search}
            onChange={(e) => onSearch(e.target.value)}
          />
        </div>
        <Select value={filter} onValueChange={(v) => onFilter(v as ActionFilter)}>
          <SelectTrigger aria-label="Kết quả" className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="changes">Trừ Không đổi</SelectItem>
            <SelectItem value="all">Tất cả dòng</SelectItem>
            {(Object.keys(ACTION_LABEL) as ProductImportAction[]).map((action) => (
              <SelectItem key={action} value={action}>
                {ACTION_LABEL[action]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-sm text-muted-foreground">
          {shown.length} / {rows.length} dòng
        </p>
      </div>
      {shown.length === 0 ? (
        <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
          Không có dòng nào phù hợp.
        </p>
      ) : (
        <DataList columns={COLUMNS} rows={shown} rowKey={(r) => r.rowNumber} />
      )}
    </div>
  )
}

function NotInFile({ products }: { products: ProductImportPreview['notInFile'] }) {
  return (
    <Card>
      <CardContent>
        <details>
          <summary className="cursor-pointer font-medium">Không có trong file ({products.length})</summary>
          <p className="mt-2 text-sm text-muted-foreground">
            Các sản phẩm này đã nhập từ KiotViet trước đây nhưng file không còn. Việc nhập không thay đổi gì ở chúng.
          </p>
          <ul className="mt-2 flex flex-col gap-1 text-sm">
            {products.map((product) => (
              <li key={product.productId} className="break-words">
                <span className="font-mono text-xs text-muted-foreground">
                  {product.code}
                  {product.kiotVietCode !== product.code && ` (${product.kiotVietCode})`}
                </span>{' '}
                {product.name}
              </li>
            ))}
          </ul>
        </details>
      </CardContent>
    </Card>
  )
}
