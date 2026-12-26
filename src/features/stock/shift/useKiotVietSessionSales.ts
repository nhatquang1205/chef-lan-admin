import { useQuery } from '@tanstack/react-query'
import { getKiotVietSessionSales } from '@/lib/api/stock'

// `linked`: products that have a KiotViet code. Any other product cannot be sold through KiotViet, so it shows nothing.
export function useKiotVietSessionSales(sessionId: number, linked: ReadonlySet<number>) {
  const sales = useQuery({
    queryKey: ['stock', 'kiotviet', 'session', sessionId],
    queryFn: () => getKiotVietSessionSales(sessionId),
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  })

  const sync = sales.data?.sync
  const sold = new Map(sales.data?.items.flatMap((i) => (i.productId === null ? [] : [[i.productId, i.quantity]])))

  // A product without an entry sold nothing, but only an up-to-date sync can say so.
  const soldOf = (productId: number) =>
    sync?.enabled
      ? (sold.get(productId) ?? (sync.failing || !linked.has(productId) ? undefined : 0))
      : undefined

  return { sync, soldOf }
}
