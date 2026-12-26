// Shop time is a fixed UTC+7 (no DST), like the backend's StockTime: never the browser's own time zone.
const OFFSET_MS = 7 * 60 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

const shopIso = (time: number) => new Date(time + OFFSET_MS).toISOString()

export const shopToday = () => shopIso(Date.now()).slice(0, 10)

export const shopClock = () => shopIso(Date.now()).slice(11, 16)

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10)
}

export function formatDay(date: string): string {
  const [year, month, day] = date.split('-')
  return `${day}/${month}/${year}`
}

export function formatShopTime(iso: string): string {
  const text = shopIso(Date.parse(iso))
  return `${text.slice(11, 16)} ${formatDay(text.slice(0, 10))}`
}

export interface DateRange {
  from: string
  to: string
}

export const DATE_PRESETS: { label: string; range: () => DateRange }[] = [
  { label: 'Hôm nay', range: () => ({ from: shopToday(), to: shopToday() }) },
  { label: '7 ngày', range: () => ({ from: addDays(shopToday(), -6), to: shopToday() }) },
  { label: '30 ngày', range: () => ({ from: addDays(shopToday(), -29), to: shopToday() }) },
  { label: 'Tháng này', range: () => ({ from: `${shopToday().slice(0, 8)}01`, to: shopToday() }) },
]

export const KIOTVIET_DATE_PRESETS: typeof DATE_PRESETS = [
  DATE_PRESETS[0],
  { label: 'Hôm qua', range: () => ({ from: addDays(shopToday(), -1), to: addDays(shopToday(), -1) }) },
  DATE_PRESETS[1],
  DATE_PRESETS[3],
]

export const defaultRange = () => DATE_PRESETS[1].range()

export function isValidDay(value: string | null): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const time = Date.parse(`${value}T00:00:00Z`)
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(value)
}

export function isValidTime(value: string | null): value is string {
  return !!value && /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
}

// The API takes at most 366 days.
export function isValidRange({ from, to }: DateRange): boolean {
  return from <= to && to <= addDays(from, 365)
}
