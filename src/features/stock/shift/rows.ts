import type { ProductResponse, SessionLineResponse, ShiftResponse } from '@/lib/api/types'
import { shopClock } from '@/lib/stockTime'

export interface StockRow {
  productId: number
  productCode: string
  productName: string
  unit: string
  imageUrl: string | null
  line?: SessionLineResponse
  group: string | null
}

const fromProduct = (product: ProductResponse, line?: SessionLineResponse): StockRow => ({
  productId: product.id,
  productCode: product.code,
  productName: product.name,
  unit: product.unit,
  imageUrl: product.imageUrl ?? null,
  line,
  group: product.category?.name ?? 'Không có danh mục',
})

// A line carries no image, so it comes from the tracked product, if it still is one.
const fromLine = (line: SessionLineResponse, product?: ProductResponse): StockRow => ({
  productId: line.productId,
  productCode: line.productCode,
  productName: line.productName,
  unit: line.unit,
  imageUrl: product?.imageUrl ?? null,
  line,
  group: null,
})

// With showAll: every tracked product by category, then the session's lines that are no longer tracked. Without: the
// session's lines, plus the products in `keep` (something was already entered for them).
export function buildRows(
  lines: SessionLineResponse[],
  tracked: ProductResponse[],
  showAll: boolean,
  keep: Set<number> = new Set(),
): StockRow[] {
  const byProduct = new Map(lines.map((line) => [line.productId, line]))
  if (showAll) {
    const trackedIds = new Set(tracked.map((p) => p.id))
    return [
      ...tracked.map((p) => fromProduct(p, byProduct.get(p.id))),
      ...lines.filter((l) => !trackedIds.has(l.productId)).map((l) => ({ ...fromLine(l), group: 'Không còn quản lý tồn' })),
    ]
  }
  const trackedById = new Map(tracked.map((p) => [p.id, p]))
  return [
    ...lines.map((l) => fromLine(l, trackedById.get(l.productId))),
    ...tracked.filter((p) => keep.has(p.id) && !byProduct.has(p.id)).map((p) => ({ ...fromProduct(p), group: null })),
  ]
}

// Accent-insensitive, so "banh mi" finds "Bánh mì".
export const fold = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()

export function matches(row: StockRow, search: string): boolean {
  return fold(`${row.productCode} ${row.productName}`).includes(fold(search.trim()))
}

export const rowKey = (productId: number) => `p${productId}`

export const productIdOfKey = (key: string) => Number(key.slice(1))

// The first shift that has not ended yet, else the last.
export function defaultShift(shifts: ShiftResponse[]): ShiftResponse | undefined {
  const now = shopClock()
  return shifts.find((s) => s.endTime > now) ?? shifts.at(-1)
}
