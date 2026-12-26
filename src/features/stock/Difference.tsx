import { formatQuantity, roundQuantity } from '@/lib/format'
import { cn } from '@/lib/utils'

export default function Difference({ value }: { value: number | null | undefined }) {
  if (value === null || value === undefined) return <>—</>
  const rounded = roundQuantity(value)
  return (
    <span className={cn('tabular-nums', rounded < 0 && 'text-destructive', rounded > 0 && 'text-green-700')}>
      {rounded > 0 ? `+${formatQuantity(rounded)}` : formatQuantity(rounded)}
    </span>
  )
}
