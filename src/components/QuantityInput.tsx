import type { ChangeEvent, ComponentProps } from 'react'
import { Input } from '@/components/ui/input'

const MAX = 1_000_000

interface Props extends Omit<ComponentProps<'input'>, 'value' | 'onChange' | 'type'> {
  value: number | null | undefined
  onChange: (value: number | null) => void
}

export default function QuantityInput({ value, onChange, ...rest }: Props) {
  const handle = (e: ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/\D/g, '')
    onChange(digits === '' ? null : Math.min(Number(digits), MAX))
  }

  return <Input {...rest} type="text" inputMode="numeric" autoComplete="off" value={value ?? ''} onChange={handle} />
}
