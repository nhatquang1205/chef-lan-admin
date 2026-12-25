import { useEffect, useRef } from 'react'
import * as draft from './closeDraft'

const DELAY = 500

// Saves the form's values shortly after a change. Once a draft exists it follows the form even when the values are back
// to the defaults, or it would keep older numbers.
export function useCloseDraft(
  sessionId: number,
  mode: draft.DraftMode,
  values: draft.CloseDraft,
  dirty: boolean,
  restored: boolean,
) {
  const exists = useRef(restored)
  const pending = useRef<(() => void) | null>(null)
  const finished = useRef(false)
  const { rows, waste, showAll } = values

  useEffect(() => {
    if (finished.current || (!dirty && !exists.current)) return
    pending.current = () => {
      pending.current = null
      exists.current = true
      draft.save(sessionId, mode, { rows, waste, showAll })
    }
    const timer = setTimeout(() => pending.current?.(), DELAY)
    return () => clearTimeout(timer)
  }, [sessionId, mode, rows, waste, showAll, dirty])

  // Leaving or reloading within the delay must not lose the last keystrokes.
  useEffect(() => {
    const flush = () => pending.current?.()
    window.addEventListener('pagehide', flush)
    return () => {
      window.removeEventListener('pagehide', flush)
      flush()
    }
  }, [])

  const drop = () => {
    pending.current = null
    exists.current = false
    draft.clear(sessionId, mode)
  }

  return {
    hasDraft: () => exists.current,
    discard: drop,
    // After a submit or when leaving for good: nothing may be saved again.
    finish: () => {
      finished.current = true
      drop()
    },
  }
}
