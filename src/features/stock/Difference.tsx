import { cn } from '@/lib/utils'

export default function Difference({ value }: { value: number | null | undefined }) {
  if (value === null || value === undefined) return <>—</>
  return (
    <span className={cn('tabular-nums', value < 0 && 'text-destructive', value > 0 && 'text-green-700')}>
      {value > 0 ? `+${value}` : value}
    </span>
  )
}
