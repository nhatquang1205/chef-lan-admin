# Plan 27: keep the close form's typed values (draft)

Why: on the shift-close form (plan 26) a seller types sold and counted numbers for every product, which takes a while
on a phone. `useUnsavedChangesPrompt` only covers a reload or closing the tab: tapping a menu item or "Hủy" leaves and
everything typed is lost.

## Decisions (confirmed)

| | |
|---|---|
| Fix | **Auto-saved draft** in the browser (`localStorage`), per shift session, not a navigation block (that would need react-router's data router) |
| Restore | Coming back to the close form for the same session restores the draft and shows "Đã khôi phục số đang nhập dở" with a button "Bỏ bản nháp" |
| Hủy | Asks before discarding when the form has values ("Bỏ các số đã nhập?"); confirming clears the draft |
| Cleared | After a successful close or correction; drafts of any other session are removed when the shift screen loads |

## Build

1. `src/features/stock/shift/closeDraft.ts`: `load(sessionId, mode)`, `save(...)`, `clear(...)`, `clearOthers(currentSessionId)`.
   Key `cheflan-stock-close-draft:{sessionId}:{close|correct}`. Value: `{ version: 1, savedAt, rows, waste, showAll }`
   (the form's own values). Ignore and remove an entry that fails to parse or has another version. Wrap every
   `localStorage` call in try/catch (private mode, full storage): a failing draft must never break the form.
2. `CloseForm.tsx`:
   - Initial values: the draft if there is one for this session and mode, else today's defaults (the prefill from the
     lines when correcting). Values for products that are no longer in the list are kept (they show up under "Hiện tất
     cả sản phẩm"); a waste row whose product is unknown is dropped.
   - Save on change, debounced about 500 ms, only once the form is dirty.
   - The restore notice and "Bỏ bản nháp" (resets to the defaults and clears the draft) above the rows.
   - "Hủy": `ConfirmDialog` when dirty or a draft exists; confirming clears the draft and leaves. Not dirty: leave.
   - Successful submit: clear the draft before leaving the form.
   - Keep `useUnsavedChangesPrompt` (reload/close still warn; the draft is the safety net).
3. `ShiftPage.tsx`: when `sessions/current` loads, `clearOthers(session?.id)`.
4. Sign-out does **not** clear drafts: they belong to the shift, and the next seller on the same phone may finish it.
5. `docs/spec.md`: row 27.

## Done when

- `pnpm lint`, `pnpm build`.
- Against the local backend on a throwaway database (as plan 26 did), 375 px: open a session, start the close form,
  type a few numbers and a waste row, tap another menu item, come back: values restored with the notice. Reload: same.
  "Bỏ bản nháp" resets. "Hủy" asks, and confirming leaves with the draft gone. A successful close leaves no draft
  (`localStorage` checked). A correction has its own draft. Taking over the next shift removes the old session's draft.
- Implementation notes added here.

## Implementation notes
