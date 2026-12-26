import { Navigate, useSearchParams } from 'react-router'
import PageHeader from '@/components/PageHeader'
import ProductsTab from './ProductsTab'

// Categories and shifts used to be tabs of this page; old links still carry `?tab=`.
const MOVED_TABS: Record<string, string> = { categories: '/stock/categories', shifts: '/stock/shifts' }

export default function CatalogPage() {
  const [searchParams] = useSearchParams()
  const movedTo = MOVED_TABS[searchParams.get('tab') ?? '']
  if (movedTo) return <Navigate to={movedTo} replace />

  return (
    <>
      <PageHeader title="Sản phẩm" />
      <ProductsTab />
    </>
  )
}
