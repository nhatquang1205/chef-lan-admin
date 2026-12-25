import { useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { EmptyState, ErrorState, LoadingState } from '@/components/states'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { listProductCategories } from '@/lib/api/stock'
import type { ProductCategoryResponse } from '@/lib/api/types'
import ProductCategoryDialog from './ProductCategoryDialog'

export default function CategoriesTab() {
  const [editing, setEditing] = useState<ProductCategoryResponse | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const categories = useQuery({ queryKey: ['stock', 'categories'], queryFn: listProductCategories })

  const openDialog = (target: ProductCategoryResponse | null) => {
    setEditing(target)
    setDialogOpen(true)
  }

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => openDialog(null)}>
          <Plus data-icon="inline-start" />
          Thêm danh mục
        </Button>
      </div>

      {categories.isPending ? (
        <LoadingState />
      ) : categories.isError && !categories.data ? (
        <ErrorState error={categories.error} onRetry={() => void categories.refetch()} />
      ) : categories.data?.length === 0 ? (
        <EmptyState title="Chưa có danh mục nào" />
      ) : (
        <Card className="overflow-hidden p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tên danh mục</TableHead>
                <TableHead className="text-right">Thứ tự</TableHead>
                <TableHead className="text-right">Số sản phẩm</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {categories.data?.map((category) => (
                <TableRow key={category.id} className="cursor-pointer" onClick={() => openDialog(category)}>
                  <TableCell>
                    <button type="button" className="text-left font-medium hover:underline">
                      {category.name}
                    </button>
                  </TableCell>
                  <TableCell className="text-right">{category.sortOrder}</TableCell>
                  <TableCell className="text-right">{category.productCount}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      <ProductCategoryDialog open={dialogOpen} onOpenChange={setDialogOpen} category={editing} />
    </>
  )
}
