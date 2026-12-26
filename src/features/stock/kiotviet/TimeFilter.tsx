import { X } from 'lucide-react'
import { useId, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface Props {
  label: string
  value: string | undefined
  onChange: (value: string | undefined) => void
}

export default function TimeFilter({ label, value = '', onChange }: Props) {
  const id = useId()
  // The URL updates in a transition: an input bound to it would be reset in the middle of typing.
  const [text, setText] = useState(value)
  const [syncedValue, setSyncedValue] = useState(value)
  if (syncedValue !== value) {
    setSyncedValue(value)
    setText(value)
  }

  const change = (next: string) => {
    setText(next)
    onChange(next || undefined)
  }

  return (
    <div className="flex items-center gap-1.5">
      <Label htmlFor={id} className="whitespace-nowrap">
        {label}
      </Label>
      <Input id={id} type="time" className="w-32" value={text} onChange={(e) => change(e.target.value)} />
      {value && (
        <Button variant="ghost" size="icon" aria-label={`Xóa ${label.toLowerCase()}`} onClick={() => change('')}>
          <X />
        </Button>
      )}
    </div>
  )
}
