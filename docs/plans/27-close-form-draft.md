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

**Built as planned** (2026-12-25).

**Files:** `src/features/stock/shift/{closeDraft.ts,useCloseDraft.ts}` (new), `CloseForm.tsx`, `ShiftPage.tsx`,
`docs/spec.md` (row 27).

**Differences and choices**

- The debounced save is in its own hook, `useCloseDraft`. It also writes a pending change when the form unmounts or on
  `pagehide`, so leaving or reloading within 500 ms loses nothing.
- Once a draft exists it is saved on every change, dirty or not: editing a restored value back to what it was would
  otherwise leave the older number in the draft.
- `CloseForm` now renders the fields only once the tracked products are loaded (needed to drop unknown waste rows). A
  failed products refetch no longer replaces a form that is already open.
- Sold and counted values of a product that is neither tracked nor in the session's lines stay in the draft but are not
  sent: the form cannot show them, and the API would refuse the whole close.
- The draft's mode (close or correct) is fixed when the form opens, because a successful close turns the session to
  Closed while the form is still on screen.
- `clearOthers` runs only on an answer fetched after the screen mounted, not on a cached one.
- A correction draft's key carries the session's `closedAt` (`:correct@{closedAt}`), which the backend sets on every save
  of the close: if the close was corrected on another device meanwhile, the older draft is not restored (and is removed),
  so it cannot overwrite the newer numbers. (Review fix.)

**Verified** (`pnpm lint`, `pnpm build`; local courses API, stock API and BFF, throwaway database `cheflan_fe27`, dropped
afterwards; headless Chrome at 375 px, as a seller)

- Leaving through the menu and reloading right after typing: values, waste row and notice restored.
- "Bỏ bản nháp" resets and removes the entry. "Hủy" asks when dirty or restored, keeps the form on cancel, removes the
  draft on confirm; an untouched form leaves directly and writes nothing.
- "Hiện tất cả sản phẩm" and a value for a product outside the lines are restored; a waste row of an unknown product is
  dropped; unparsable and other-version entries are removed.
- A successful close and a successful correction leave no draft; the correction has its own `:correct` entry.
- Sign-out keeps the draft; taking over the next shift removes the old session's one.
- With `localStorage` throwing on every call the form still works.

**Not verified**: a real phone (only an emulated viewport), private mode in a real browser.
