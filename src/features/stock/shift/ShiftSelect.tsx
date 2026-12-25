import FieldLabel from '@/components/FieldLabel'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { ShiftResponse } from '@/lib/api/types'

interface Props {
  shifts: ShiftResponse[]
  value: number | undefined
  onChange: (shiftId: number) => void
}

export default function ShiftSelect({ shifts, value, onChange }: Props) {
  return (
    <div className="flex flex-col gap-2">
      <FieldLabel htmlFor="shift" required>
        Ca
      </FieldLabel>
      <Select value={value ? String(value) : ''} onValueChange={(v) => onChange(Number(v))}>
        <SelectTrigger id="shift" className="w-full sm:w-72">
          <SelectValue placeholder="Chọn ca" />
        </SelectTrigger>
        <SelectContent>
          {shifts.map((shift) => (
            <SelectItem key={shift.id} value={String(shift.id)}>
              {shift.name} ({shift.startTime}–{shift.endTime})
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
