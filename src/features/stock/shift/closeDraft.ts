import { z } from 'zod'

// What the seller has typed in the close form, kept in the browser so leaving the form does not lose it.
const PREFIX = 'cheflan-stock-close-draft:'
const VERSION = 1

const valuesSchema = z.object({
  rows: z.record(z.string(), z.object({ sold: z.number().nullish(), counted: z.number().nullish() })),
  waste: z.array(
    z.object({
      productId: z.number().nullable(),
      quantity: z.number().nullable(),
      reason: z.enum(['Expired', 'Damaged', 'Other']).nullable(),
      note: z.string(),
    }),
  ),
})

const draftSchema = valuesSchema.extend({ version: z.literal(VERSION), savedAt: z.string(), showAll: z.boolean() })

export type CloseValues = z.infer<typeof valuesSchema>
export type CloseDraft = CloseValues & { showAll: boolean }
// A correction draft is tied to the close it corrects (closedAt changes on every save of the close), so a draft left
// on this phone never overwrites a newer correction made elsewhere.
export type DraftMode = 'close' | `correct@${string}`

const keyOf = (sessionId: number, mode: DraftMode) => `${PREFIX}${sessionId}:${mode}`

// Every storage call is guarded: private mode or a full storage must never break the form.
function remove(key: string) {
  try {
    localStorage.removeItem(key)
  } catch {
    // Nothing to do without storage.
  }
}

export function load(sessionId: number, mode: DraftMode): CloseDraft | null {
  const key = keyOf(sessionId, mode)
  if (mode !== 'close') removeStaleCorrections(sessionId, key)
  try {
    const text = localStorage.getItem(key)
    if (text === null) return null
    const { rows, waste, showAll } = draftSchema.parse(JSON.parse(text))
    return { rows, waste, showAll }
  } catch {
    remove(key)
    return null
  }
}

export function save(sessionId: number, mode: DraftMode, draft: CloseDraft) {
  try {
    const value = { version: VERSION, savedAt: new Date().toISOString(), ...draft }
    localStorage.setItem(keyOf(sessionId, mode), JSON.stringify(value))
  } catch {
    // The form keeps working without a draft.
  }
}

export const clear = (sessionId: number, mode: DraftMode) => remove(keyOf(sessionId, mode))

export function clearOthers(currentSessionId: number | undefined) {
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith(PREFIX) && !key.startsWith(`${PREFIX}${currentSessionId}:`)) remove(key)
    }
  } catch {
    // Nothing to do without storage.
  }
}

function removeStaleCorrections(sessionId: number, currentKey: string) {
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith(`${PREFIX}${sessionId}:correct@`) && key !== currentKey) remove(key)
    }
  } catch {
    // Nothing to do without storage.
  }
}
