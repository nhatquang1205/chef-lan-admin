import { Fragment, type ReactNode } from 'react'
import { Search } from 'lucide-react'
import ProductThumb from '@/components/ProductThumb'
import { Input } from '@/components/ui/input'
import ProductCell from '../ProductCell'
import type { StockRow } from './rows'

export function SearchBox({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <div className="relative w-full sm:w-72">
      <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        type="search"
        className="pl-8"
        placeholder="Tìm sản phẩm…"
        aria-label="Tìm sản phẩm"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        // Enter must not submit the surrounding form.
        onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
      />
    </div>
  )
}

export function RowProduct({ row }: { row: StockRow }) {
  return (
    <div className="flex min-w-0 items-start gap-2">
      <ProductThumb url={row.imageUrl} size="md" alt="" />
      <ProductCell item={row} />
    </div>
  )
}

export default function ProductRows({ rows, children }: { rows: StockRow[]; children: (row: StockRow) => ReactNode }) {
  if (rows.length === 0) return <p className="text-sm text-muted-foreground">Không có sản phẩm nào.</p>
  return (
    <ul className="flex flex-col gap-2">
      {rows.map((row, i) => (
        <Fragment key={row.productId}>
          {row.group && row.group !== rows[i - 1]?.group && (
            <li className="pt-2 text-sm font-semibold text-muted-foreground">{row.group}</li>
          )}
          {children(row)}
        </Fragment>
      ))}
    </ul>
  )
}
