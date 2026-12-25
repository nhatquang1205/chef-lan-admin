# Plan 26: stock screens (batches, shift, reports, catalog)

Why: the stock API is built (backend stock plans 3, 4 and 7) but nobody can use it. Bakers enter batches, sellers take
over, approve batches and close their shift, managers read the reports and keep the catalog. Bakers and sellers work
**on a phone** in the shop, so every screen except the catalog is designed for 375 px first.

## Decisions (confirmed)

| | |
|---|---|
| Menu | Four items, each with its own permission: **Mẻ bánh** `/stock/batches` (`stock.production.write`), **Ca bán hàng** `/stock/shift` (`stock.shift.operate`), **Báo cáo kho** `/stock/reports` (`stock.reports.read`), **Sản phẩm kho** `/stock/catalog` (`stock.catalog.manage`, tabs Sản phẩm / Danh mục / Ca làm). Placed after Đơn hàng, before Nhân viên. A baker sees only Mẻ bánh |
| Close form | Lists by default only products **with a quantity** (opening stock or approved batches in this session, i.e. the session's lines); a checkbox **"Hiện tất cả sản phẩm"** shows every tracked product, grouped by category, with a search box |
| Tracked products | Every stock form loads products with `trackStock=true` only (backend plan 7). The catalog shows and edits the switch "Quản lý số lượng tồn". **Exception:** a product switched off while it still has stock stays in the session's lines and must be counted until it reaches 0, so the close and handover forms always show the session's lines (whatever their product's flag), and the waste product picker offers them too |
| Refresh | The shift screen refetches every **30 seconds** while it is open, and on window focus |
| Reports | Open on the **last 7 days** (shop time, UTC+7); presets Hôm nay / 7 ngày / 30 ngày / Tháng này, plus a custom range |

## API

Backend contracts: `chef-lan/docs/stock/plans/03-stock-api-foundation.md` (catalog), `04-stock-workflow.md` (workflow,
the **source of truth** for every shape below; read its "API contract" and "Implementation notes"), `07-track-stock-flag.md`.
All through the BFF under `/api/v1/stock/`. Summary:

- Catalog: `GET/POST products`, `GET/PUT/DELETE products/{id}`, `GET products/units`, `GET products?q&categoryId&trackStock`;
  `GET/POST product-categories`, `PUT/DELETE product-categories/{id}`; `GET/POST shifts`, `PUT/DELETE shifts/{id}`.
- Batches: `GET batches?status&mine&page&pageSize`, `POST batches`, `PUT/DELETE batches/{id}`, `POST batches/{id}/approve { quantity? }`.
- Sessions: `GET sessions/current` -> `{ session }`, `POST sessions { shiftId, counts }`, `PUT sessions/{id}/close { lines, waste }`,
  `GET sessions?from&to&page&pageSize`, `GET sessions/{id}`.
- Reports: `GET reports/summary|differences|current-stock`.

Prices are VND whole numbers. Quantities are whole numbers (max 1,000,000). Dates `yyyy-MM-dd`, times `HH:mm`.

Error codes to translate in `src/lib/api/errors.ts`:

| code | Vietnamese |
|---|---|
| `stock.product_code_taken` | Mã sản phẩm đã được dùng. |
| `stock.category_name_taken` | Đã có danh mục tên này. |
| `stock.category_in_use` | Danh mục còn sản phẩm. Hãy chuyển sản phẩm sang danh mục khác trước. |
| `stock.unknown_category` | Danh mục không tồn tại (có thể vừa bị xoá). |
| `stock.shift_name_taken` | Đã có ca tên này. |
| `stock.shift_overlap` | Giờ của ca này trùng với một ca khác. |
| `stock.unknown_product` | Sản phẩm không tồn tại (có thể vừa bị xoá). Tải lại trang. |
| `stock.product_not_tracked` | Sản phẩm này không quản lý số lượng tồn. |
| `stock.unknown_shift` | Ca không tồn tại (có thể vừa bị xoá). |
| `stock.batch_not_pending` | Mẻ này đã được duyệt, không sửa được nữa. |
| `stock.batch_not_yours` | Bạn chỉ sửa được mẻ do mình nhập. |
| `stock.no_open_session` | Chưa có ca nào đang mở. Người bán cần nhận ca trước khi duyệt. |
| `stock.batches_pending` | Còn mẻ bánh chờ duyệt. Duyệt hết trước khi kết ca. |
| `stock.count_missing` | Còn sản phẩm chưa đếm. (show the codes from the message, highlight those rows) |
| `stock.session_locked` | Ca này đã được nhận bàn giao, không sửa được nữa. |
| `stock.session_still_open` | Ca trước chưa kết ca. |
| `stock.shift_order` | Ca này không thể mở: phải sau ca gần nhất (cùng ngày, giờ bắt đầu muộn hơn) và chưa mở trong hôm nay. |
| `stock.batch_not_found`, `stock.session_not_found`, `stock.product_not_found`, `stock.category_not_found`, `stock.shift_not_found` | Không tìm thấy dữ liệu. Tải lại trang. |
| `conflict` (409 from a concurrent save) | Dữ liệu vừa được người khác thay đổi. Tải lại và thử lại. |

Check what code the 409 from `ConflictException` actually carries in the backend (`GlobalExceptionHandler`) and use it.

## Build

### Shared

1. `src/lib/api/types.ts`, `src/lib/api/stock.ts`: types and one function per endpoint (`adminFetch`), mutations
   invalidate the affected keys (`['stock', ...]`).
2. `src/lib/stockTime.ts`: today in shop time (UTC+7, fixed offset, like the backend's `StockTime`), date presets, and
   formatting `yyyy-MM-dd` -> `dd/MM/yyyy`.
3. `src/components/ProductPicker.tsx`: a searchable product combobox (shadcn `Popover` + `Command`, as in `CourseForm`)
   showing `code — name (unit)`, fed by `GET products?trackStock=true`. Big enough to tap on a phone.
4. `src/components/QuantityInput.tsx`: `inputMode="numeric"`, whole numbers 0-1,000,000, empty allowed where the field
   is optional; h-8 like other inputs (the conventions forbid mixed heights), full width on mobile.
5. Labels in `src/lib/format.ts`: session status (Đang mở / Đã kết ca / Đã bàn giao), batch status (Chờ duyệt / Đã
   duyệt), waste reason (Hết hạn / Hỏng / Khác), difference type (Lệch kiểm đếm / Lệch mẻ bánh / Lệch bàn giao).
6. `navItems.ts` and `App.tsx`: the four items and their `RequirePermission` route groups. Icons from lucide
   (`Croissant`, `Store`, `ChartColumn`, `Package`; pick the closest existing ones).

### Mẻ bánh (`src/features/stock/batches/`)

7. Top card "Nhập mẻ bánh": `ProductPicker`, quantity (required, >= 1), note (optional, 500), button "Nhập mẻ". On
   success: toast "Đã nhập mẻ, chờ người bán duyệt", form clears, list refreshes.
8. List below, newest first, "Tải thêm" paging (50): toggle **Của tôi / Tất cả** (`mine`). Each item is a card on
   mobile, a table row from `md`: product, quantity, note, entered by and time, status badge; approved items show
   "Duyệt: {approvedQuantity}" (highlighted when different from the quantity) and who approved. Pending items the user
   may edit (own, or any for Admin): "Sửa" (dialog with the same fields) and "Xoá" (`ConfirmDialog`).

### Ca bán hàng (`src/features/stock/shift/`)

9. `ShiftPage` reads `GET sessions/current` (`refetchInterval: 30000`, refetch on focus) and shows one of three states.
10. **No session yet** ("Bắt đầu ca đầu tiên"): explanation line, shift `Select` (default: the first shift whose end is
    after the current shop time, else the last), and the starting-stock table: every tracked product grouped by
    category with a search box, one `QuantityInput` per row (empty = 0). Button "Nhận ca". `POST sessions` with only
    the non-empty counts.
11. **Open**: header "{shift} · {date}" with "Mở lúc {time} bởi {name}".
    - **Mẻ chờ duyệt** (`GET batches?status=Pending`, same 30 s refresh): each item: product, quantity, baker, time;
      buttons "Duyệt" (agree) and "Số khác" (inline `QuantityInput`, 0 allowed, then "Duyệt"). Empty: "Không có mẻ nào
      chờ duyệt".
    - **Trong ca**: the session's lines: product, Đầu ca (opening), Nhập (produced).
    - Button **"Kết ca"** opens the close form (step 13). If batches are waiting, the button stays enabled but the form
      shows a warning on top; the API refuses with `stock.batches_pending` anyway.
12. **Closed** (waiting for the next seller):
    - Read-only summary of the close (the lines table of step 15) with "Kết ca bởi {name} lúc {time}" and a button
      **"Sửa kết ca"** (the close form, prefilled).
    - **Nhận ca** card: shift `Select` (default as in step 10, among shifts allowed after the closed one), and the
      handover table: each line of the closed session with the outgoing count shown; an empty `QuantityInput` per row
      whose placeholder is the outgoing count ("để trống = đồng ý"). "Hiện tất cả sản phẩm" adds every other tracked
      product (found on the shelf). Rows where the entered number differs from the outgoing count are highlighted.
      Button "Nhận ca" (`ConfirmDialog` summarising how many products differ). `POST sessions` with only the entered
      counts.
13. **Close form** (`CloseForm.tsx`, a full page section on mobile, not a cramped dialog):
    - Rows default to the session's lines; checkbox **"Hiện tất cả sản phẩm"** adds every tracked product, grouped by
      category, with a search box. Rows that must be counted (opening > 0 or produced > 0) are marked "Bắt buộc đếm".
    - Each row: product, Đầu ca, Nhập, **Đã bán** (`QuantityInput`, empty = 0), **Đếm được** (`QuantityInput`, required
      on marked rows), and a live "Dự kiến / Lệch" read-out computed as the backend does
      (expected = opening + produced − sold − waste of that product; difference = counted − expected; red when negative).
      On mobile each row is a stacked card.
    - **Hàng huỷ** section: "Thêm dòng huỷ" adds a row (`ProductPicker`, quantity >= 1, reason Select, note). A product
      may have several rows.
    - Submit "Kết ca" / "Lưu sửa kết ca": `PUT sessions/{id}/close` with every row that has a value (rows with neither
      sold nor count are left out) and the waste rows. Client-side check of required counts before sending; on
      `stock.count_missing` highlight the products named in the message.
    - Prefill when correcting: sold and counted from the lines, waste rows from `session.waste`.
    - `useUnsavedChangesPrompt` while the form is dirty (counting takes a while; a stray navigation must not lose it).

### Báo cáo kho (`src/features/stock/reports/`)

14. `ReportsPage` with tabs **Tồn hiện tại**, **Tổng hợp**, **Chênh lệch**, **Các ca**, tab in the URL. A shared date
    range control (presets + two date inputs, in the URL as `from`/`to`) on the last three tabs.
    - Tồn hiện tại: basis line ("Theo ca {shift} {date}, đang mở: tồn đầu ca + mẻ đã duyệt" / "…đã kết ca, chờ nhận
      ca: số đếm" / "Chưa có ca nào"), table product, unit, quantity.
    - Tổng hợp: session count; table code, product, unit, Nhập, Bán, Huỷ, Lệch (variance red/green). Totals row.
    - Chênh lệch: type filter (all / three types), table: date, shift, type, product, Số ghi nhận (`entered`), Số thực
      tế (`actual`), Lệch, Người nhập, Người duyệt, note. Link to the session.
    - Các ca: paged table: date, shift, status, mở bởi, kết ca bởi, nhận ca bởi, số dòng lệch; row -> session detail.
15. `SessionDetailPage` `/stock/reports/sessions/:id`: header (shift, date, status, the three who/when lines); lines
    table (Đầu ca, Nhập, Bán, Huỷ, Dự kiến, Đếm (ca này), Đếm (ca sau), Lệch); batches table (product, baker's quantity,
    approved quantity, baker, approver, time); waste table (product, quantity, reason, note).

### Sản phẩm kho (`src/features/stock/catalog/`), desktop-first

16. `CatalogPage` with tabs Sản phẩm / Danh mục / Ca làm (tab in the URL).
17. Products: filters search, category, Quản lý tồn (Tất cả / Có / Không); table code, name, category, unit, price
    (`formatVnd`), hạn dùng (days or "—"), quản lý tồn badge. "Thêm sản phẩm" and row click open `ProductDialog`:
    code (optional on create: "Để trống để tự sinh mã"), name, unit (input with a datalist from `GET products/units`),
    category (Select with "Không có danh mục"), price (`VndInput`), shelf life days (optional), **Quản lý số lượng tồn**
    (Switch, default on). PUT sends every field. Delete in the dialog with `ConfirmDialog`.
18. Categories: table name, sort order, product count; dialog name + sort order; delete (409 in use -> message).
19. Shifts: table name, start, end (ordered by start); dialog name + two `type="time"` inputs; delete. Note under the
    table: "Mỗi ngày có cùng các ca. Các ca không được trùng giờ."
20. `docs/spec.md`: row 26 and the API reference lines.

## Done when

- `pnpm lint`, `pnpm build`.
- Against the local backend with stock plans 4 and 7 (courses API, stock API, BFF; `Smtp__Host=` empty), seeded with
  two shifts, a few products in two categories (one untracked) by the catalog screens themselves. In the browser:
  - **375 px**, as a baker account (`@example.com`, only `stock.production.write`): only "Mẻ bánh" in the menu; enter,
    edit and delete a batch; the untracked product is not in the picker.
  - **375 px**, as a seller (`stock.shift.operate` + `stock.reports.read`): first take-over with starting counts;
    approve one batch as is and one with another number; close (a required count missing is caught before sending);
    correct the close once; take over the next shift with one different count.
  - **1280 px**, reports: current stock in Open and Closed state, summary, differences (all three types appear), session
    list and detail.
  - Catalog CRUD at 1280 px, including the 409 messages (code taken, category in use, overlapping shift).
- Implementation notes added here.

## Implementation notes

**Built as planned** (2026-12-25).

**Files**

- Shared: `src/lib/api/{stock.ts,types.ts,errors.ts}`, `src/lib/{stockTime.ts,format.ts}`,
  `src/components/{ProductPicker,QuantityInput}.tsx`, `navItems.ts`, `App.tsx`.
- `src/features/stock/`: `DataList` (cards on a phone, table from `md`), `SessionLines`, `ProductCell`, `Difference`;
  `batches/`, `shift/` (`ShiftPage`, `FirstShift`, `PendingBatches`, `CloseForm`, `TakeOverCard`), `reports/`,
  `catalog/`.
- `docs/spec.md`: row 26 and the stock API reference.

**Differences and choices**

- The backend's `ConflictException` 409 has **no `code`**, so there is no `conflict` entry: the existing 409 fallback
  in `messageFor` shows "Dữ liệu vừa được người khác thay đổi. Vui lòng tải lại trang.", slightly different from the
  wording in the table above.
- `stock.count_missing` codes are parsed from the problem `detail` (they are nowhere else).
- Reports are also laid out for a phone (cards), not only tables.
- Each shift form has a search box only while every product is listed; the first take-over always lists every product.
- With "Hiện tất cả sản phẩm" off again, products that already have a typed value stay listed.
- When no shift can follow the closed one today, the take-over card says so instead of showing the form.
- The close form warns about waiting batches only on the first close (a correction is not refused for them).
- `useUnsavedChangesPrompt` covers reload and closing the tab only, like on the other forms: an in-app menu click or
  "Hủy" leaves the close form and drops what was typed.
- The waiting-batch list shows at most 100.

**Verified** (local courses API, stock API and BFF, throwaway database `cheflan_fe26`, dropped afterwards; headless
Chrome)

- `pnpm lint`, `pnpm build`.
- 1280 px, catalog through its screens: create, edit, delete, filters and search; 409 code taken, category in use,
  overlapping shift; end before start.
- 375 px, baker: only "Mẻ bánh" in the menu, other stock routes forbidden; enter, edit, delete a batch; the untracked
  product is not in the picker.
- 375 px, seller: first take-over with starting counts; approve as is and with another number; close refused while a
  batch waits; missing required counts caught before sending; close with waste; correct once; take over with one
  different count. A new batch appears within 30 s; a half-filled close form survives the refetch and a reload asks
  first.
- Product switched off with stock: still listed and required at close, offered for waste, gone from the baker's picker.
- Reports at 1280 px and 375 px: current stock Open and Closed, summary, differences (all three types, type filter),
  session list and detail, presets and an invalid range. No horizontal overflow on any screen captured.

**Not verified**: a real phone (only an emulated 375 px viewport), and nothing against a deployed environment.
