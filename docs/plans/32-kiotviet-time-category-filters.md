# Plan 32: "Bán hàng KiotViet": filter by a time span and by category

Why: staff want to see what sold between two moments (e.g. 06:00 on 24/12 to 21:00 on 25/12) and per category.
Backend: `../chef-lan/docs/stock/plans/12-kiotviet-invoice-lines.md`, read its API contract first (new query
parameters `fromTime`, `toTime`, `categoryId`, `uncategorized`; response unchanged).

## Decisions (confirmed)

| | |
|---|---|
| Time | One continuous span: the existing date range plus an optional start time on the first day and end time on the last day. Without times: whole days, as today. |
| Category | One dropdown: "Tất cả danh mục" (default), each stock category, "Chưa có trong danh mục" (codes not in our catalog). |
| Rest | Search, presets, totals, sync status and the close form stay as they are. |

## Build

1. `src/lib/api/stock.ts` / `types.ts`: `KiotVietSalesParams` gains `fromTime?: string` (`HH:mm`), `toTime?: string`,
   `categoryId?: number`, `uncategorized?: boolean`. Send only what is set.
2. `src/features/stock/kiotviet/KiotVietSalesPage.tsx`:
   - Next to the date range: two optional time inputs, "Từ giờ" (applies to the first day) and "Đến giờ" (applies to
     the last day), `type="time"`, empty by default, each with a way to clear it. A short muted line under the filters
     when a time is set, e.g. "Từ 06:00 24/12/2026 đến 21:00 25/12/2026", so the span is unambiguous.
     Client check: on a single day, start time must be before end time (show a message, do not query).
   - Category `Select` from the stock categories (the existing categories query used by the catalog; reuse its hook /
     query key), with the two special options. "Chưa có trong danh mục" sends `uncategorized=true`.
   - Keep every filter in the URL (`fromTime`, `toTime`, `category` = id or `none`), like `from`/`to`/`q` today, so a
     link reproduces the view. Presets ("Hôm nay", ...) keep the times as they are; clearing is explicit.
   - 375 px: filters wrap; no horizontal scroll.
3. `docs/spec.md`: row 32.

## Done when

- `pnpm lint` and `pnpm build` pass.
- Browser check against the local BFF and stock API with backend plan 12 (main session): a span across two days, a
  category, "Chưa có trong danh mục", clearing the times, a reload keeps the filters (URL), 375 px and 1280 px.

## Implementation notes

Done 2026-12-26, browser check pending.

**Files.** `src/lib/api/types.ts` (`KiotVietSalesParams`); `src/features/stock/kiotviet/{KiotVietSalesPage,TimeFilter}.tsx`;
`src/lib/stockTime.ts` (`isValidTime`); `docs/spec.md` (row 32, API reference line).

**Differences from the plan.**

- `src/lib/api/stock.ts` is unchanged: its `read()` already leaves out unset parameters.
- `TimeFilter` keeps the typed text in local state (synced from the URL): React Router updates the URL in a transition,
  and an input bound straight to it would be reset mid-typing.

**Choices the plan left open.**

- With one time set, the line under the filters reads e.g. "Từ 00:00 24/12/2026 đến 21:00 25/12/2026" or
  "Từ 06:00 24/12/2026 đến hết ngày 25/12/2026".
- On one day, "Đến giờ" 00:00 without a start time counts as invalid too (the start is 00:00).
- A malformed `fromTime` / `toTime` / `category` in the URL is ignored.

**Verified.** `pnpm lint`, `pnpm build`.

**Not verified.** No browser check and no call against a backend (backend plan 12 was still being built): the main
session does the "Done when" browser check.

Browser check (main session, 2026-12-26, local stack with backend plan 12, fake invoices): 06:00 24/12 to 21:00 25/12
keeps a 20:59 sale and drops 21:00 and 05:30; Breakfast and "Chưa có trong danh mục" filter as expected; clearing a
time widens the span; a reload of the URL keeps every filter; 375 px wraps cleanly. Two URL updates fired in the same
instant (two clear buttons clicked by a script within milliseconds) can lose the first one (React Router's functional
update reads the location of that render); not reachable by hand.
