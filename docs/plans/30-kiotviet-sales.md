# Plan 30: "Bán hàng KiotViet" screen and the KiotViet number on the close form

Why: KiotViet sales are now polled by the stock API (backend `../chef-lan/docs/stock/plans/10-kiotviet-sales-sync.md`,
read its API contract first). Staff want one screen to follow what sold, and the close form should show KiotViet's
number next to the "Đã bán" the seller types, so a difference stands out.

## Decisions (confirmed)

| | |
|---|---|
| Screen | Own menu item "Bán hàng KiotViet" (`/stock/kiotviet-sales`), shown with `stock.reports.read` (Admin always) |
| Rows | One per product: code, name, category (when the product is in our catalog), quantity sold; total at the bottom |
| Filters | Product name/code search and a date range (business days, UTC+7) |
| Close form | "Đã bán" stays typed by the seller; KiotViet's quantity for that shift is shown beside it and a difference is highlighted |

## Build

1. API (`src/lib/api/stock.ts`, types): `getKiotVietSales({ from, to, q })`, `getKiotVietSessionSales(sessionId)`,
   `getKiotVietStatus()`; the `sync` object type.
2. Nav (`src/components/navItems.ts`): "Bán hàng KiotViet" after "Báo cáo kho", permission `stock.reports.read`, an
   icon from lucide (e.g. `Receipt`). Route guarded the same way.
3. `src/features/stock/kiotviet/KiotVietSalesPage.tsx`:
   - Date range: presets Hôm nay (default) / Hôm qua / 7 ngày / Tháng này, plus two date inputs; use the shop clock
     helpers in `src/lib/stockTime.ts` for "today". Search box (debounced ~300 ms, sent as `q`).
   - Table (desktop) / cards (375 px): KiotViet code, name, category (muted "Chưa có trong danh mục" when null),
     quantity right-aligned; total quantity row. Empty state "Không có sản phẩm bán ra trong khoảng này".
   - Sync status line at the top from `sync`: `enabled: false` -> "Chưa bật đồng bộ KiotViet" (neutral); `failing` ->
     amber warning "Đồng bộ KiotViet đang lỗi, số liệu có thể chưa đầy đủ" with the last success time; otherwise
     "Cập nhật lúc HH:mm". Refetch every 60 s while the page is visible.
4. Close form (`src/features/stock/shift/CloseForm.tsx`, the close and the correct modes; not take-over or first
   shift):
   - Fetch `getKiotVietSessionSales(session.id)` (refetch every 60 s while open). Map by `productId`.
   - In each row next to "Đã bán": "KiotViet: N" (muted). When the seller has typed a value and it differs from N,
     highlight the pair (amber, like the take-over difference) and show the difference ("Lệch +2" / "Lệch −1").
     No KiotViet entry for a product = 0 when the sync is enabled and not failing; show nothing when it is disabled.
   - Rows: **unchanged** (confirmed): the KiotViet number only appears on rows the form already shows (with or
     without "Hiện tất cả sản phẩm"). No extra rows, no note for KiotViet items outside the list.
   - Do not auto-fill "Đã bán" and do not put KiotViet numbers into the close draft (`closeDraft.ts`).
   - The sync status line (short version) above the rows when `failing` or `enabled: false`.
5. `docs/spec.md`: row 30.

## Done when

- `pnpm lint` and `pnpm build` pass.
- Against the local backend with plan 10 in and its fake KiotViet stub (see the backend plan's Done when), on a
  throwaway local database: the screen shows the fixture's products for today, search with and without accents, the
  date presets, the three sync states (disabled, ok, failing); the close form shows "KiotViet: N" and highlights a
  typed difference.
- Headless Chrome at 375 px and 1280 px for the screen and the close form.

## Implementation notes

Done 2026-12-25.

**Files.** `src/lib/api/{stock,types}.ts`; `src/components/navItems.ts` (icon `ShoppingBag`; `Receipt` is taken by
"Đơn hàng"); `src/App.tsx`; `src/features/stock/kiotviet/{KiotVietSalesPage,SyncStatus}.tsx`;
`src/features/stock/shift/{CloseForm.tsx,useKiotVietSessionSales.ts}`; `src/features/stock/reports/DateRangeControl.tsx`
(optional `presets` prop) and `src/lib/stockTime.ts` (`KIOTVIET_DATE_PRESETS`); `docs/spec.md`.

**Choices the plan left open.**

- Range and search are in the URL (`from`, `to`, `q`), as on the other list screens. Without dates it stays "today".
- While the sync is failing, a product with a KiotViet entry still shows the number and the difference; one without an
  entry shows nothing (0 cannot be trusted).
- Enabled but never yet successful (and not failing): "Đang chờ lần đồng bộ đầu tiên".
- `getKiotVietStatus()` exists as listed, but no screen calls it: both responses already carry `sync`.

**Follows the plan, worth a decision.** A product that did not come from KiotViet (no `kiotVietCode`) shows
"KiotViet: 0", so any "Đã bán" above 0 on it is highlighted.

**Verified.** `pnpm lint`, `pnpm build`. Through the BFF on a throwaway local database (dropped afterwards), stock API
against a local KiotViet stub, headless Chrome at 375 and 1280 px with no horizontal overflow or console errors: menu
item; screen rows, total, search with and without accents and by code, presets, invalid range; states disabled, ok and
failing; close form "KiotViet: N", "Lệch +3" / "Lệch −1", the close draft holds no KiotViet number, correct mode; the
open close form turned to the failing state by its own refetch.

**Not verified.** Real KiotViet, a non-Admin account (menu/route permission is the same mechanism as "Báo cáo kho"),
a real phone, the deploy.

**Review change (main session):** a product without a KiotViet code shows no "KiotViet: N" (it cannot be sold through
KiotViet, so 0 would flag every typed sale as a difference). `useKiotVietSessionSales(sessionId, linked)`.
