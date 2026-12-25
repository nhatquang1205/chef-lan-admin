import { useSearchParams } from 'react-router'
import PageHeader from '@/components/PageHeader'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { defaultRange, isValidDay, isValidRange, type DateRange } from '@/lib/stockTime'
import CurrentStockTab from './CurrentStockTab'
import DateRangeControl from './DateRangeControl'
import DifferencesTab from './DifferencesTab'
import SessionsTab from './SessionsTab'
import SummaryTab from './SummaryTab'

const TABS = [
  { value: 'current', label: 'Tồn hiện tại' },
  { value: 'summary', label: 'Tổng hợp' },
  { value: 'differences', label: 'Chênh lệch' },
  { value: 'sessions', label: 'Các ca' },
]

export default function ReportsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = TABS.find((t) => t.value === searchParams.get('tab'))?.value ?? 'current'
  const from = searchParams.get('from')
  const to = searchParams.get('to')
  const range: DateRange = isValidDay(from) && isValidDay(to) ? { from, to } : defaultRange()

  const update = (changes: Record<string, string>) =>
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        for (const [key, value] of Object.entries(changes)) next.set(key, value)
        next.delete('page')
        return next
      },
      { replace: true },
    )

  return (
    <>
      <PageHeader title="Báo cáo kho" />
      <Tabs value={tab} onValueChange={(next) => update({ tab: next })}>
        <TabsList className="max-w-full">
          {TABS.map((t) => (
            <TabsTrigger key={t.value} value={t.value}>
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>

        {tab !== 'current' && (
          <div className="pt-2">
            <DateRangeControl value={range} onChange={(next) => update({ from: next.from, to: next.to })} />
          </div>
        )}

        <TabsContent value={tab} className="min-w-0 pt-2">
          {tab === 'current' ? (
            <CurrentStockTab />
          ) : !isValidRange(range) ? (
            <p role="alert" className="text-sm text-destructive">
              Khoảng ngày không hợp lệ: ngày bắt đầu phải trước ngày kết thúc, tối đa 366 ngày.
            </p>
          ) : tab === 'summary' ? (
            <SummaryTab range={range} />
          ) : tab === 'differences' ? (
            <DifferencesTab range={range} />
          ) : (
            <SessionsTab range={range} />
          )}
        </TabsContent>
      </Tabs>
    </>
  )
}
