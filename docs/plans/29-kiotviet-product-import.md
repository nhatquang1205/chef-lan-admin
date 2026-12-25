# Plan 29: import stock products from a KiotViet export

Why: the shop's 243 products already live in KiotViet; staff should not type them again. Backend and the full API
contract: `../chef-lan/docs/stock/plans/09-kiotviet-product-import.md` (read it first: preview and apply endpoints,
row actions, error codes, what is updated and what is kept).

## Decisions (confirmed)

| | |
|---|---|
| Where | A page `/stock/catalog/import` ("Nhập sản phẩm từ KiotViet"), opened by a button on the catalog's product tab; only for `stock.catalog.manage`, like the other catalog writes |
| Flow | Pick the .xlsx -> preview (nothing saved) -> tick groups -> "Nhập" -> back to the catalog with a summary toast |
| Stock tracking | Each KiotViet group of the file has a "Quản lý tồn" checkbox, pre-ticked from the backend's `trackStock`. Applies to **new** products only; say so next to the list |
| Everything else | Decided by the backend (all rows imported, unit `cái`, re-import updates name, category, price) |

## Build

1. `src/lib/api/types.ts` / `src/lib/api/stock.ts`: `ProductResponse.kiotVietCode?: string | null`; types for the
   preview and the apply result; `previewProductImport(file)` and `applyProductImport(file, trackedGroups)` as
   multipart POSTs through the BFF (reuse the existing upload helper in `src/lib/api/uploads.ts` if it fits, so a 401
   signs out the same way; a plain `fetch` with `FormData` is fine otherwise). After apply, invalidate the stock
   products and categories queries (`invalidateStock` or equivalent).
2. `src/features/stock/catalog/ProductImportPage.tsx` (route registered next to the catalog, inside the
   `stock.catalog.manage` guard; follow `src/features/customers/CustomerImportPage.tsx` for layout, file picking and
   the summary style):
   - File input (`.xlsx` only, 5 MB client check with the same message as the server). Picking a file calls preview;
     show a spinner; a new file replaces the preview.
   - Summary badges: Mới / Cập nhật / Không đổi / Lỗi with counts.
   - Groups card: one row per group (name, row count, "Danh mục mới" badge when `categoryId` is null) with the
     "Quản lý tồn" checkbox; buttons "Chọn tất cả" / "Bỏ chọn tất cả". Note under it: "Chỉ áp dụng cho sản phẩm mới;
     sản phẩm đã có giữ nguyên cài đặt."
   - Rows: a filter by action (default: everything except Không đổi), search by code or name (accent-insensitive like
     the shift rows), a table with row number, KiotViet code, our code, name, group, price (VND format), and for Update
     the changed fields ("Tên", "Danh mục", "Giá bán"), for Error the translated reason. Mobile (375 px): stacked cards,
     no horizontal scrolling of the page.
   - "Không có trong file" (collapsed list) when `notInFile` is not empty, with a line explaining nothing happens to
     them.
   - Button "Nhập {create + update} sản phẩm" (disabled when 0 or while sending); confirm with `ConfirmDialog` stating
     the numbers. On success: toast "Đã tạo X, cập nhật Y sản phẩm (Z danh mục mới)" and navigate to the catalog. On a
     409: toast asking to preview again, and re-run the preview.
3. Catalog (`ProductsTab.tsx`): the "Nhập từ KiotViet" button (catalog manage only); show `kiotVietCode` in small muted
   text under our code when it differs from it (nothing when equal or null).
4. Error translations: the four `stock.import_*` codes and the row error codes (`missing_code`, `invalid_code`,
   `duplicate_code`, `missing_name`, `name_too_long`, `group_too_long`, `invalid_price`).
5. `docs/spec.md`: row 29.

## Done when

- `pnpm lint` and `pnpm build` pass.
- Against the local backend with plan 9 in, on a **throwaway local database** (create, migrate both contexts, drop it
  afterwards), with an `@example.com` staff account holding `stock.catalog.manage`:
  - the real export at `/private/tmp/claude-501/s/885190637038/scratchpad/kv-export/products.xlsx` (product data only;
    do not copy it into the repo): preview shows 243 rows and 22 groups; tick Breakfast, Bánh ngọt, Bánh mặn, Bánh mì,
    Croissant; apply; the catalog shows the products with their categories and the right "Quản lý tồn";
  - preview the same file again: all Không đổi, and the five groups are pre-ticked;
  - an edited copy (one name changed, one bad price) in your scratch folder: one Cập nhật, one Lỗi;
  - a non-xlsx file shows the translated error.
  - headless Chrome at 375 px and 1280 px for the preview page.

## Implementation notes

Implemented 2026-12-25, not committed.

**Files**
- New: `src/features/stock/catalog/ProductImportPage.tsx` (route `/stock/catalog/import` in `src/App.tsx`, inside the
  `stock.catalog.manage` guard).
- `src/lib/api/types.ts`, `stock.ts` (`previewProductImport`, `applyProductImport` through `adminFetch` with
  `FormData`), `errors.ts` (four `stock.import_*` messages, `importRowMessage` for row codes).
- `catalog/ProductsTab.tsx` (button, muted KiotViet code); `shift/rows.ts` (`fold` exported for the row search).

**Differences and details**
- The button has no own permission check: the whole catalog page is behind `stock.catalog.manage`, like "Thêm sản phẩm".
- After a 409 the preview is re-run but the user's ticks are kept (same file, nothing was saved).
- The rows use the existing stock `DataList` (cards below `md`, table from `md`).

**Verified** (`pnpm lint`, `pnpm build`; headless Chrome against Vite, BFF :5060 and the local APIs, throwaway database
`cheflan_plan29`, dropped afterwards, `@example.com` staff holding only `stock.catalog.manage`)
- Real export through the BFF: 243 rows, 22 groups, none ticked; five ticked and applied; toast with 22 new categories;
  110 products tracked, all in the five groups. A hand-made product holding `SP000034` made that row import as
  `SP000001`, and the catalog showed the KiotViet code under it.
- Same file again: 243 Không đổi, five pre-ticked, button disabled. Edited copy: 1 Cập nhật, 1 Lỗi, then applied.
  Copy with a row removed: "Không có trong file (1)". Text file, missing column and 6 MB file: translated messages.
- 409 (faked by intercepting the apply request): toast, preview re-run, ticks kept.
- 375 px and 1280 px: no horizontal page scrolling on the import page or catalog. On a phone the catalog table still
  scrolls inside its card, as before.

**Not verified:** nginx in front of the BFF; a real concurrent-apply 409; a 401 during the upload.
