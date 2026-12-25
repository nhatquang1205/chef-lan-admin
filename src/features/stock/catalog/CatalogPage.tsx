import { useSearchParams } from 'react-router'
import PageHeader from '@/components/PageHeader'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import CategoriesTab from './CategoriesTab'
import ProductsTab from './ProductsTab'
import ShiftsTab from './ShiftsTab'

const TABS = [
  { value: 'products', label: 'Sản phẩm', Content: ProductsTab },
  { value: 'categories', label: 'Danh mục', Content: CategoriesTab },
  { value: 'shifts', label: 'Ca làm', Content: ShiftsTab },
]

export default function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = TABS.find((t) => t.value === searchParams.get('tab'))?.value ?? 'products'

  return (
    <>
      <PageHeader title="Sản phẩm kho" />
      <Tabs value={tab} onValueChange={(next) => setSearchParams({ tab: next }, { replace: true })}>
        <TabsList>
          {TABS.map((t) => (
            <TabsTrigger key={t.value} value={t.value}>
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {TABS.map(({ value, Content }) => (
          <TabsContent key={value} value={value} className="min-w-0 pt-2">
            <Content />
          </TabsContent>
        ))}
      </Tabs>
    </>
  )
}
