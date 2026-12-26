# Plan 33: two-level left menu (Khoá học, Nhà hàng, Quản lí chung)

Why: the menu is one flat list of ten items mixing the course business and the restaurant/bakery. The owner wants
it grouped, and the stock catalog's tabs (products, categories, shifts) turned into their own menu items.

## Decisions (confirmed)

| | |
|---|---|
| Groups | **Khoá học**: Khóa học, Danh mục, Khách hàng, Đơn hàng. **Nhà hàng**: Sản phẩm, Danh mục, Mẻ bánh, Ca bán hàng, Báo cáo kho, Dữ liệu KiotViet. **Quản lí chung**: Nhân viên, Ca làm. Group titles exactly as written here. |
| Style | Always open: a small muted group title, its items under it. No collapsing. A group with no item the user may see is hidden entirely (title included). Same in the mobile sheet. |
| Catalog tabs | Become separate pages, no tab bar: Sản phẩm (`/stock/catalog`, as today, so `/stock/catalog/import` and its breadcrumb stay), Danh mục (`/stock/categories`), Ca làm (`/stock/shifts`). |
| Renames | "Sản phẩm kho" -> "Sản phẩm"; "Bán hàng KiotViet" -> "Dữ liệu KiotViet" (menu item and that page's title). |
| Permissions | Unchanged per page: Sản phẩm, Danh mục (Nhà hàng) and Ca làm keep `stock.catalog.manage`; the rest as today. |

## Build

1. `src/components/navItems.ts`: replace the flat list with groups, e.g.
   `NAV_GROUPS: { title: string; items: NavItem[] }[]`, items keeping `to`, `label`, `icon`, `permission`. Export a
   flattened `NAV_ITEMS` (in group order) for `HomePage` ("`/` opens the first item the user may see" must keep
   working). Icons: reuse today's; pick a lucide icon for the new Danh mục (Nhà hàng) and Ca làm items (e.g. `Tags`
   / `Clock`). Keep the same icon for both "Danh mục" items only if it reads fine; a different one is ok.
2. `src/components/AppLayout.tsx` `NavLinks`: render group title + items; skip empty groups; spacing between groups.
   Active state as today (`NavLink`). The two "Danh mục" items have different paths, so there is no ambiguity.
3. Pages: split `src/features/stock/catalog/CatalogPage.tsx` into three pages (or keep `CatalogPage` as the products
   page) each with its own `PageHeader` title ("Sản phẩm", "Danh mục sản phẩm" or "Danh mục", "Ca làm"); reuse
   `ProductsTab`, `CategoriesTab`, `ShiftsTab` content as-is (rename files only if it stays simple). Check that
   `ProductsTab` still reads its own search params (`category`, search) correctly once the `tab` param is gone.
4. `src/App.tsx`: routes `/stock/categories` and `/stock/shifts` under the same `stock.catalog.manage` guard as
   `/stock/catalog`. Old links `/stock/catalog?tab=categories|shifts` redirect (replace) to the new paths.
5. Update texts that say "Sản phẩm kho" (e.g. `ProductImportPage` breadcrumb) and the KiotViet page title.
6. `docs/spec.md`: row 33; the README / docs that list menu items, if any.

## Done when

- `pnpm lint` and `pnpm build` pass.
- Browser (main session): as Admin all three groups show; a staff account with only `stock.shift.operate` sees only
  "Nhà hàng" with "Ca bán hàng"; `/stock/catalog?tab=shifts` lands on `/stock/shifts`; 375 px mobile sheet shows the
  groups; `/` still opens the first visible item.

## Implementation notes

Files:

- `src/components/navItems.ts`: `NAV_GROUPS`, plus `NAV_ITEMS` flattened in group order (used by `HomePage`, unchanged).
  The new Danh mục item uses `Shapes`, Ca làm uses `Clock`.
- `src/components/AppLayout.tsx`: group titles and items, empty groups hidden.
- `src/features/stock/catalog/`: `CatalogPage` is now the products page and redirects `?tab=categories|shifts`; new
  `StockCategoriesPage` ("Danh mục sản phẩm") and `ShiftsPage` ("Ca làm"). The tab components are reused unchanged.
- `src/App.tsx`: the two new routes under `stock.catalog.manage`.
- Texts: `ProductImportPage` breadcrumb, `KiotVietSalesPage` title.

Beyond the plan:

- `FirstShift.tsx` told the user to create shifts under "Sản phẩm kho"; it now says "mục Ca làm".
- The longer menu could be cut off on a short screen, so the desktop sidebar and the mobile sheet now scroll.

Because `/` follows the new order, a non-course account with several stock permissions can now land on a different page
(for example Sản phẩm before Mẻ bánh).

Verified: `pnpm lint` and `pnpm build` pass (the build's `__dirname` and chunk size warnings are not from this change).
`ProductsTab` reads only `q`, `category` and `tracked`, so it does not depend on the removed `tab` param (by reading
the code). Not verified: nothing was clicked through in a browser; the main session does that check.

Browser check (main session, 2026-12-26): as Admin the three groups show at 1280 px and in the 375 px sheet;
`/stock/catalog?tab=shifts` lands on `/stock/shifts`; Sản phẩm, Danh mục sản phẩm and Ca làm open as their own pages;
at 1280×500 the sidebar scrolls on its own; a temporary staff account in "Quản lý khoá học" only sees "Khoá học" and
`/` opens Khóa học.
