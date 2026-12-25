import { useQuery } from '@tanstack/react-query'
import { listProducts, listShifts } from '@/lib/api/stock'

export function useTrackedProducts() {
  return useQuery({
    queryKey: ['stock', 'products', { trackStock: true }],
    queryFn: () => listProducts({ trackStock: true }),
  })
}

export function useShifts() {
  return useQuery({ queryKey: ['stock', 'shifts'], queryFn: listShifts })
}
