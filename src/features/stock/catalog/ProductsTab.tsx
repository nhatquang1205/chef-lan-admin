import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { FileUp, Plus, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import ProductThumb from '@/components/ProductThumb'
import { EmptyState, ErrorState, LoadingState } from '@/components/states'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { listProductCategories, listProducts } from '@/lib/api/stock'
import type { ProductListParams, ProductResponse } from '@/lib/api/types'
import { formatVnd } from '@/lib/format'
import ProductDialog from './ProductDialog'

const ALL = 'all'

export default function ProductsTab() {
  const [searchParams, setSearchParams] = useSearchParams()
  const categoryId = Number(searchParams.get('category'))
  const tracked = searchParams.get('tracked')
  const params: ProductListParams = {
    q: searchParams.get('q') ?? undefined,
    categoryId: Number.isInteger(categoryId) && categoryId > 0 ? categoryId : undefined,
    trackStock: tracked === 'yes' ? true : tracked === 'no' ? false : undefined,
  }
  const urlQuery = params.q ?? ''
  const [searchText, setSearchText] = useState(urlQuery)
  const [editing, setEditing] = useState<ProductResponse | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)

  const [syncedQuery, setSyncedQuery] = useState(urlQuery)
  if (syncedQuery !== urlQuery) {
    setSyncedQuery(urlQuery)
    setSearchText(urlQuery)
  }

  function update(changes: Record<string, string | undefined>) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        for (const [key, value] of Object.entries(changes)) {
          if (value) next.set(key, value)
          else next.delete(key)
        }
        return next
      },
      { replace: true },
    )
  }

  useEffect(() => {
    const trimmed = searchText.trim()
    if (trimmed === urlQuery) return
    const timer = setTimeout(() => {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current)
          if (trimmed) next.set('q', trimmed)
          else next.delete('q')
          return next
        },
        { replace: true },
      )
    }, 300)
    return () => clearTimeout(timer)
  }, [searchText, urlQuery, setSearchParams])

  const products = useQuery({
    queryKey: ['stock', 'products', params],
    queryFn: () => listProducts(params),
    placeholderData: keepPreviousData,
  })
  const categories = useQuery({ queryKey: ['stock', 'categories'], queryFn: listProductCategories })

  const hasFilters = Boolean(params.q || params.categoryId || params.trackStock !== undefined)

  const openDialog = (target: ProductResponse | null) => {
    setEditing(target)
    setDialogOpen(true)
  }

  const addButton = (
    <Button onClick={() => openDialog(null)}>
      <Plus data-icon="inline-start" />
      Thêm sản phẩm
    </Button>
  )

  return (
    <>
      <div className="mb-4 flex flex-wrap gap-2">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-8"
            placeholder="Mã, tên sản phẩm…"
            aria-label="Tìm sản phẩm"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
        </div>
        <Select
          value={params.categoryId ? String(params.categoryId) : ALL}
          onValueChange={(v) => update({ category: v === ALL ? undefined : v })}
        >
          <SelectTrigger aria-label="Danh mục" className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Tất cả danh mục</SelectItem>
            {categories.data?.map((category) => (
              <SelectItem key={category.id} value={String(category.id)}>
                {category.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={tracked ?? ALL} onValueChange={(v) => update({ tracked: v === ALL ? undefined : v })}>
          <SelectTrigger aria-label="Quản lý tồn" className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Quản lý tồn: Tất cả</SelectItem>
            <SelectItem value="yes">Quản lý tồn: Có</SelectItem>
            <SelectItem value="no">Quản lý tồn: Không</SelectItem>
          </SelectContent>
        </Select>
        <div className="flex flex-wrap gap-2 sm:ml-auto">
          <Button variant="outline" asChild>
            <Link to="/stock/catalog/import">
              <FileUp data-icon="inline-start" />
              Nhập từ KiotViet
            </Link>
          </Button>
          {addButton}
        </div>
      </div>

      {products.isPending ? (
        <LoadingState />
      ) : products.isError && !products.data ? (
        <ErrorState error={products.error} onRetry={() => void products.refetch()} />
      ) : products.data?.length === 0 ? (
        hasFilters ? (
          <EmptyState title="Không có sản phẩm phù hợp" description="Thử đổi hoặc bỏ bớt bộ lọc." />
        ) : (
          <EmptyState title="Chưa có sản phẩm nào" action={addButton} />
        )
      ) : (
        <Card className={`overflow-hidden p-0 transition-opacity ${products.isPlaceholderData ? 'opacity-60' : ''}`}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã</TableHead>
                <TableHead>Tên sản phẩm</TableHead>
                <TableHead>Danh mục</TableHead>
                <TableHead>Đơn vị</TableHead>
                <TableHead className="text-right">Giá bán</TableHead>
                <TableHead className="text-right">Hạn dùng</TableHead>
                <TableHead>Quản lý tồn</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.data?.map((product) => (
                <TableRow key={product.id} className="cursor-pointer" onClick={() => openDialog(product)}>
                  <TableCell className="font-mono text-xs whitespace-nowrap">
                    {product.code}
                    {product.kiotVietCode && product.kiotVietCode !== product.code && (
                      <div className="text-muted-foreground">{product.kiotVietCode}</div>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <ProductThumb url={product.imageUrl} alt="" />
                      <button type="button" className="text-left font-medium hover:underline">
                        {product.name}
                      </button>
                    </div>
                  </TableCell>
                  <TableCell>{product.category?.name ?? '—'}</TableCell>
                  <TableCell>{product.unit}</TableCell>
                  <TableCell className="text-right whitespace-nowrap">{formatVnd(product.salePriceVnd)}</TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    {product.shelfLifeDays ? `${product.shelfLifeDays} ngày` : '—'}
                  </TableCell>
                  <TableCell>
                    <Badge variant={product.trackStock ? 'secondary' : 'outline'}>
                      {product.trackStock ? 'Có' : 'Không'}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      <ProductDialog open={dialogOpen} onOpenChange={setDialogOpen} product={editing} />
    </>
  )
}
