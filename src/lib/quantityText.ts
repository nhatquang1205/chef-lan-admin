export const MAX_QUANTITY = 1_000_000

const TYPED = /^\d*(\.\d{0,3})?$/

// What was typed in a count field. A comma is a decimal point, never a thousands separator. Null means the change
// is refused (a second separator, or a 4th decimal): the field keeps its previous text.
export function parseQuantityText(raw: string): { text: string; value: number | null } | null {
  const text = raw.replace(/[^\d.,]/g, '').replace(/,/g, '.')
  if (!TYPED.test(text)) return null
  if (text === '' || text === '.') return { text, value: null }
  const value = Number(text)
  return value > MAX_QUANTITY ? { text: String(MAX_QUANTITY), value: MAX_QUANTITY } : { text, value }
}
