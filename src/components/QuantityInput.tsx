import { useState, type ChangeEvent, type ComponentProps, type FocusEvent } from 'react'
import { Input } from '@/components/ui/input'
import { formatQuantity } from '@/lib/format'
import { parseQuantityText } from '@/lib/quantityText'

interface Props extends Omit<ComponentProps<'input'>, 'value' | 'onChange' | 'type'> {
  value: number | null | undefined
  onChange: (value: number | null) => void
}

// Focused: the typed text, so "2," and "2.0" stay as typed. Not focused: grouped ("1,500"). The grouping is removed
// on focus, because a comma that gets parsed is a decimal point.
export default function QuantityInput({ value, onChange, onFocus, onBlur, ...rest }: Props) {
  const [focused, setFocused] = useState(false)
  const [text, setText] = useState('')
  const current = value ?? null
  const plain = current === null ? '' : String(current)
  // The typed text gives way when the value was changed from outside (restored draft, reset).
  const typed = parseQuantityText(text)?.value === current ? text : plain

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const parsed = parseQuantityText(e.target.value)
    if (!parsed) return
    setFocused(true)
    setText(parsed.text)
    onChange(parsed.value)
  }

  const handleFocus = (e: FocusEvent<HTMLInputElement>) => {
    setFocused(true)
    setText(plain)
    onFocus?.(e)
  }

  const handleBlur = (e: FocusEvent<HTMLInputElement>) => {
    setFocused(false)
    onBlur?.(e)
  }

  return (
    <Input
      {...rest}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      value={focused ? typed : current === null ? '' : formatQuantity(current)}
      onChange={handleChange}
      onFocus={handleFocus}
      onBlur={handleBlur}
    />
  )
}
