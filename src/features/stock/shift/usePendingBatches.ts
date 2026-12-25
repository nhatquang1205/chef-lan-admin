import { useQuery } from '@tanstack/react-query'
import { listBatches } from '@/lib/api/stock'

// The shift screen stays open in the shop: new batches must show up without a reload.
export const SHIFT_REFRESH = { refetchInterval: 30_000, refetchOnWindowFocus: true } as const

export function usePendingBatches() {
  return useQuery({
    queryKey: ['stock', 'batches', { status: 'Pending' }],
    queryFn: () => listBatches({ status: 'Pending', pageSize: 100 }),
    ...SHIFT_REFRESH,
  })
}
