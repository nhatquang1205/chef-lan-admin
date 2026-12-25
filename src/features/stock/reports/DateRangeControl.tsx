import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { DATE_PRESETS, isValidDay, type DateRange } from '@/lib/stockTime'

export default function DateRangeControl({ value, onChange }: { value: DateRange; onChange: (range: DateRange) => void }) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
      <div className="flex flex-wrap gap-2">
        {DATE_PRESETS.map((preset) => {
          const range = preset.range()
          const active = range.from === value.from && range.to === value.to
          return (
            <Button key={preset.label} variant={active ? 'default' : 'outline'} onClick={() => onChange(range)}>
              {preset.label}
            </Button>
          )
        })}
      </div>
      <div className="flex items-center gap-2">
        {(['from', 'to'] as const).map((key) => (
          <Input
            key={key}
            type="date"
            aria-label={key === 'from' ? 'Từ ngày' : 'Đến ngày'}
            className="w-full sm:w-40"
            value={value[key]}
            onChange={(e) => isValidDay(e.target.value) && onChange({ ...value, [key]: e.target.value })}
          />
        ))}
      </div>
    </div>
  )
}
