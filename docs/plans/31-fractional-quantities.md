# Plan 31: stock quantities can be fractional (0.5), shown as 1,000,000.5

Why: the shop sells half items (KiotViet recorded 0.5 of a panini), so every stock quantity may now have up to 3
decimals. Backend: `../chef-lan/docs/stock/plans/11-fractional-quantities.md` (read its API contract first: same
routes and fields, quantities are JSON numbers with up to 3 decimals). Today `QuantityInput` drops everything but
digits, so "2.5" becomes 25, and every quantity is printed raw.

## Decisions (confirmed)

| | |
|---|---|
| Scope | Every stock quantity field: batch (create, edit, approve), starting stock (first shift), take-over counts, close form sold / counted, waste quantity; and every place a quantity is shown (session lines, reports, differences, current stock, batches, KiotViet sales, the close form's KiotViet number and "Lệch"). |
| Precision | Up to 3 decimals. All products. |
| Display | `1,000,000.5`: comma between thousands, dot before decimals (`en-US` style), at most 3 decimals, no trailing zeros (`5`, not `5.000`). Prices keep their `1.000.000 ₫` (`formatVnd`, unchanged). |
| Typing | A comma typed in a count field is a **decimal point** (the Vietnamese iPhone number pad types `,`): `2,5` and `2.5` both mean 2.5. No thousands separators are typed. |
| Limits | Batch and waste quantity must be `> 0` (was `>= 1`); the others `>= 0`; max 1,000,000; more than 3 decimals is refused in the form. |

## Build

1. `src/lib/format.ts`: `formatQuantity(n: number): string` using
   `new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 })` (grouping on). Also a small `roundQuantity(n)`
   (`Math.round(n * 1000) / 1000`) for client-side sums, so `0.1 + 0.2` never shows as `0.30000000000000004`.
2. `src/components/QuantityInput.tsx` (used only by stock forms: FirstShift, TakeOverCard, PendingBatches, CloseForm,
   and BatchFields if it has its own input; check):
   - `inputMode="decimal"`; accept digits and one decimal separator (`.` or `,`, a `,` is read as `.`), at most 3
     digits after it; ignore other characters. Max 1,000,000 as today.
   - Keep the typed text while the field has focus, so `2,` or `2.0` does not jump while typing (local text state,
     synced from `value` when the value changes from outside, e.g. a restored draft or a reset). `onChange` still
     gives `number | null`.
   - While not focused, show the value with `formatQuantity` (so `1500` shows `1,500`), or keep the raw number:
     implementer's choice, but whatever is shown must parse back to the same value when edited (a `,` thousands
     separator must never be re-read as a decimal point: strip grouping before editing).
3. `src/features/stock/batches/batchSchema.ts`: quantity `> 0` ("Số lượng phải lớn hơn 0."), at most 3 decimals.
   Same rule for the waste quantity in the close form, and the approve quantity in `PendingBatches` (`>= 0` if the
   backend allows approving 0 today; keep its current lower bound, only allow decimals).
4. Close form (`src/features/stock/shift/CloseForm.tsx`): `wasted` and `expected` (lines ~96-101) and the KiotViet
   "Lệch" go through `roundQuantity`; shown with `formatQuantity`. `closeDraft.ts` already stores numbers: no change
   besides accepting decimals (it does).
5. Display: replace raw quantity rendering with `formatQuantity` everywhere it shows a stock quantity:
   `SessionLines.tsx`, `Difference.tsx` (keep the `+` sign and colours: `+0.5`, `-1,000.5`), `ProductRows.tsx` if it
   prints numbers, reports (`SummaryTab` totals via `roundQuantity`, `DifferencesTab`, `CurrentStockTab`,
   `SessionDetailPage`), `BatchesPage`, `PendingBatches`, `TakeOverCard`, `FirstShift`, `KiotVietSalesPage` (rows and
   total), `useKiotVietSessionSales` / CloseForm "KiotViet: N". Grep for every quantity field name (`quantity`,
   `approvedQuantity`, `opening`, `produced`, `sold`, `waste`, `expected`, `counted`, `handoverCounted`,
   `finalCounted`, `variance`, `totalQuantity`) under `src/features/stock` and `src/lib/api`. Counts such as
   `productCount`, `sessionCount`, `varianceLineCount` are not quantities: leave them.
6. `src/lib/api/types.ts`: types stay `number`; update comments that say "whole number" if any.
7. `docs/spec.md`: row 31.

## Done when

- `pnpm lint` and `pnpm build` pass.
- Against the local BFF and stock API with the backend plan 11 in (headless Chrome, 375 px and 1280 px):
  - typing `2,5` in "Đã bán" stores 2.5 and the row shows expected / difference with decimals; `0.1234` is refused;
  - a batch of `0,5` is created and approved; the batch list shows `0.5`;
  - a number ≥ 1000 shows as `1,000` (or `1,000.5`), a whole number never shows `.000`;
  - the KiotViet sales page shows today's rows (the local database has them from the live check) with `formatQuantity`.
- No price display changed.

## Implementation notes

**Files.**
- `src/lib/format.ts`: `formatQuantity`, `roundQuantity` (also turns `-0` into `0`).
- `src/lib/quantityText.ts` (new): the parsing rules of the count field, pure.
- `src/components/QuantityInput.tsx`: decimal input; grouped when not focused, raw (no commas) when focused.
- `batches/batchSchema.ts`, `shift/CloseForm.tsx` (waste): `> 0`, at most 3 decimals.
- Display: `SessionLines`, `Difference`, `BatchesPage`, `PendingBatches`, `TakeOverCard`, `CloseForm`,
  `KiotVietSalesPage`, `SummaryTab`, `CurrentStockTab`, `DifferencesTab`, `SessionDetailPage`.
- `docs/spec.md`: row 31 and one line in the API reference.

**Choices and differences from the plan.**
- A 4th decimal or a second separator is refused (the field keeps its previous text), not trimmed or rounded. So
  pasting `0.1234` into an empty field leaves it empty.
- `FirstShift.tsx` needed no edit: it prints no quantity. `BatchFields.tsx` uses `QuantityInput`, so no edit either.
  `types.ts` had no "whole number" comment.
- The approve quantity keeps `>= 0` (what the backend validator allows); it has no zod schema, the input limits it.
- `Difference` rounds its own value, so every "Lệch" is safe from float tails.

**Verified.** `pnpm lint` and `pnpm build` pass. A throwaway harness (the real `QuantityInput`, `formatQuantity` and
parser, in headless Chrome with native editing commands) passed 40 checks: `2,5` and `2.5` give 2.5; a 4th decimal is
refused; 1500 shows `1,500`, edits as `1500` and `.5` appended gives 1500.5, not 1.5; 5 shows `5`; outside changes and
reset while focused are picked up.

**Not verified.** Nothing was run against the BFF or stock API, and no screen was opened at 375 px or 1280 px: that
browser check ("Done when", second item) is left to the main session.

Browser check (main session, 2026-12-26, local BFF + stock API with plan 11, 1280 px and 375 px): starting stock
`2,5` -> 2.5 and `1500` -> `1,500`; a batch of `0,5` created and approved as `1,5`; close with sold `1000,5` shows
`1,000.5`, expected 499.5, difference `+0.5`, and counted `0,3` gives `-0.2`; a 4th decimal typed key by key is
ignored (`0.123` stays); current stock and differences tabs show `0.3`, `0.5`, `1.5`, `+1`. A whole `0.1234` entered
at once (paste) leaves the field empty, as noted above.
