# Plan 34: import shows tracking changes; Admin can delete a shift

Why: the KiotViet import now applies the "Quản lý tồn" ticks to every product of the file's groups, existing ones
included, and only an Admin may delete a shift. Backend: `../chef-lan/docs/stock/plans/13-import-tracking-and-shift-delete.md`
(read its API contract: preview rows gain `trackStock`, delete is Admin-only).

## Decisions (confirmed)

| | |
|---|---|
| Import | Ticking a group turns tracking on for all its products in the file, unticking turns it off, new or existing. The preview says how many existing products will change before applying. |
| Shift delete | A delete action on the Ca làm page, shown only to role Admin, with a confirmation. |

## Build

1. Types: `ProductImportRow.trackStock: boolean | null`.
2. `src/features/stock/catalog/ProductImportPage.tsx`:
   - Next to each group tick (or in the group list), show the number of existing products whose tracking would change
     with the current ticks, e.g. "3 sản phẩm sẽ bật quản lý tồn" / "5 sản phẩm sẽ tắt quản lý tồn", computed from
     preview rows (`trackStock !== null` and differs from the tick for that row's group). Recomputed live when a tick
     changes; nothing shown when 0.
   - Update the explanatory text if it says ticks apply to new products only.
   - The apply result already shows counts; no change needed beyond wording if any.
3. Ca làm page (`ShiftsTab` / `ShiftsPage`): a delete action per shift for `user?.role === 'Admin'` only (as
   `BatchesPage` checks the role), using the existing `ConfirmDialog`: "Xóa ca {name}? Các ca bán hàng đã có vẫn giữ
   tên ca." Calls `DELETE /api/v1/stock/shifts/{id}` (add `deleteShift` in `src/lib/api/stock.ts` if missing),
   invalidates the shifts query, toast on success; show the API error on failure (403 if the role changed meanwhile).
4. `docs/spec.md`: row 34.

## Done when

- `pnpm lint` and `pnpm build` pass.
- Browser (main session) against the local stack with backend plan 13: preview of the real export shows tracking change
  counts that follow the ticks; apply; Admin deletes a test shift; a non-Admin with `stock.catalog.manage` sees no
  delete action.

## Implementation notes

Files changed:

- `src/lib/api/types.ts`: `ProductImportRow.trackStock`.
- `src/features/stock/catalog/ProductImportPage.tsx`: counts of existing products whose tracking would turn on or off
  (in the group card, live with the ticks, hidden when 0); explanatory text updated.
- `src/features/stock/catalog/ShiftDialog.tsx`: delete button and confirmation for role Admin only; new confirm text.
- `docs/spec.md`: row 34.

Differences from the plan:

- A delete action (with `ConfirmDialog` and `deleteShift`) already existed in the shift edit dialog, open to anyone on
  the page. It was restricted to Admin instead of adding a second one.
- The preview keeps tracking-only rows as `Unchanged`, so the "Nhập N sản phẩm" button (disabled at 0) and the confirm
  text now count those rows as updates too. Without this, a file that only changes tracking could not be applied. The
  result badges and row filter still show the API's counts, so the button can be higher than "Mới" + "Cập nhật".
- Group names are compared without case, as the backend does.

Verified: `pnpm lint` and `pnpm build` pass (the chunk size warning is only a warning). Not verified: no browser
click-through and nothing run against a backend (the main session does the browser check).

Browser check (main session, 2026-12-26, local stack with backend plan 13): Admin deletes a test shift from its edit
dialog (confirmation text, toast, list empties). Import preview of the real export with Croissant unticked shows
"7 sản phẩm sẽ tắt quản lý tồn" and enables "Nhập 7 sản phẩm" (not applied). The non-Admin case is the same role check
as BatchesPage, and the backend refuses it (403, checked in backend plan 13).
