# Admin web — spec

## Context

Chef Lan's staff currently manage course content with Postman against the backend (`../chef-lan`). This app
replaces that for **courses, lessons and lesson videos** (plans 01–09), then **categories, customers, invitations and
access grants** (plans 10–14). Staff accounts and permission groups came in plan 25, the bakery stock screens in plan 26.

## Decisions

| | |
|---|---|
| App type | Vite + React + TypeScript SPA, built to static files (`dist/`) |
| UI | shadcn/ui (`radix-nova`) + Tailwind v4, Vietnamese text only |
| Routing | `react-router` (declarative `<BrowserRouter>` / `<Routes>`) |
| Server state | `@tanstack/react-query` |
| Forms | `react-hook-form` + `zod` (`@hookform/resolvers`) |
| Toasts / reorder | `sonner` / `@dnd-kit/core` + `@dnd-kit/sortable` |
| Auth | Through the BFF (`ChefLan.Admin.Bff`): the staff tokens stay in its httpOnly cookie, the browser holds none and never refreshes; menu and routes follow the user's `permissions` |
| Production hosting | **Its own domain** (separate from the customer site), static files from nginx, which also proxies `/api/` to the BFF on the same host (same-origin, no CORS). Needs backend stock plan 5. See `deploy/README.md` |
| API base URL | None: the app always calls `/api` on its own origin; in dev the Vite proxy forwards it to the BFF (`VITE_DEV_API_TARGET`, default `:5060`) |

## API reference (what the plans use)

The app calls only the BFF, same origin; the session cookie goes along by itself and the BFF attaches the staff token.
Enums are strings. Money is integer VND.

**Auth**
- `POST /api/bff/login` `{ email, password }` → `{ user: StaffResponse }` · `POST /api/bff/logout` → 204
- `GET /api/bff/me` → `StaffResponse { id, email, displayName, role, jobTitle?, mustChangePassword, permissions: string[] }`
- `POST /api/v1/admins/auth/change-password` `{ currentPassword, newPassword }` → 204, ends the session (log in again)
- Errors: `identity.invalid_credentials` (401), `identity.account_locked`, `identity.account_inactive`,
  `identity.current_password_incorrect`, `bff.not_signed_in` / `bff.session_expired` (401: go to login),
  `bff.upstream_unavailable`. Login is rate limited (5/min): 429. A missing permission is 403.

**Categories** (read only here)
- `GET /api/v1/admins/categories?status=&q=` → `CategoryAdminResponse[] { id, name, slug, description?, thumbnailUrl?, displayOrder, status: "Active"|"InActive" }`

**Courses** (`/api/v1/admins/courses`)
- `GET ?status=Draft|Published|Archived&q=&categorySlug=&level=&isSharedModule=true|false&sort=Newest|PriceAsc|PriceDesc|Title&page=1&pageSize=12`
  → `PagedResult<CourseListItemResponse> { items, page, pageSize, totalCount, totalPages, hasPrevious, hasNext }`;
  item = `{ id, slug, title, subtitle?, thumbnailUrl?, level, status, publishedAt?, priceVnd, compareAtPriceVnd?, priceDisplay, lessonCount, totalDurationSeconds, accessDurationDays?, categories: CategoryResponse[] }`
- `GET /{id}` → `CourseAdminDetailResponse { id, slug, title, subtitle?, description?, whatYouWillLearn?, metaDescription?, thumbnailUrl?, promoVideoUrl?, level, status, publishedAt?, priceVnd, compareAtPriceVnd?, currency, accessDurationDays?, lessonCount, totalDurationSeconds, enrollmentCount, legacyFacebookGroupUrl?, isSharedModule, categories }`
- `POST` / `PUT /{id}` — JSON `CourseRequest { title, subtitle?, description?, whatYouWillLearn?, metaDescription?, thumbnailUrl?, promoVideoUrl?, priceVnd, compareAtPriceVnd?, accessDurationDays?, legacyFacebookGroupUrl?, categoryIds?, level, isSharedModule }`
  **or** `multipart/form-data` with the same fields plus `thumbnailFile` (JPEG/PNG/WebP ≤ 5 MB) instead of
  `thumbnailUrl` (both = 400 `course.thumbnail_conflict`); `categoryIds` repeated once per id. 201 / 200 with the detail.
  PUT replaces everything: omitted thumbnail = cleared. `compareAtPriceVnd >= priceVnd`. Unknown category: 400 `course.unknown_categories`.
- `DELETE /{id}` → 204 (soft delete)
- `POST /{id}/publish` → 204, or 409 `course.no_published_lesson` / `course.no_playable_video`
- `POST /{id}/unpublish` → 204 (back to Draft)
- Server-owned (never sent): slug, status, publishedAt, currency, counters.

**Lessons**
- `GET /api/v1/admins/courses/{courseId}/lessons` → `LessonAdminListItemResponse[] { id, courseId, slug, title, sortOrder, isPublished, priceVnd?, includedInCourse, videoCount, durationSeconds }`
- `POST /api/v1/admins/courses/{courseId}/lessons` · `PUT /api/v1/admins/lessons/{id}` — `LessonRequest { title, description?, recipes?, resourcesUrl?, isPublished = true, priceVnd?, includedInCourse = true }`
  → `LessonAdminDetailResponse` (list item fields + `description?, recipes?, resourcesUrl?`). `recipes` is Markdown.
  `includedInCourse: false` (add-on, bought separately) **requires** `priceVnd`.
- `GET /api/v1/admins/lessons/{id}` · `DELETE /api/v1/admins/lessons/{id}` (204)
- `PUT /api/v1/admins/courses/{courseId}/lessons/order` `{ lessonIds: [...] }` → 204, all live lessons exactly once, else 400 `order.mismatch`

**Lesson videos**
- `GET /api/v1/admins/lessons/{lessonId}/videos` → `LessonVideoAdminResponse[] { id, lessonId, publicId, sortOrder, title, description?, provider, externalId?, url?, thumbnailUrl?, durationSeconds, isFree, freeTillSeconds?, isPublished }`
- `POST /api/v1/admins/lessons/{lessonId}/videos` · `PUT /api/v1/admins/lesson-videos/{id}` — `LessonVideoRequest { title, description?, externalId?, url?, thumbnailUrl?, durationSeconds, isFree, freeTillSeconds?, provider = "Bunny", isPublished = true }`
  Rules: `freeTillSeconds` only when `isFree`, and > 0; a published video needs `externalId` or `url` (unless provider `None`).
  Providers: `None, YouTube, Vimeo, Cdn, Facebook, Bunny` (Bunny is the normal one: `externalId` = Bunny video id).
- `GET /api/v1/admins/lesson-videos/{id}` · `DELETE /api/v1/admins/lesson-videos/{id}` (204)
- `PUT /api/v1/admins/lessons/{lessonId}/videos/order` `{ videoIds: [...] }` → 204

**Uploads** (`/api/v1/admins/uploads`)
- `POST /images` multipart field `file` (JPEG/PNG/WebP ≤ 5 MB) → `{ url }`
- `POST /videos` multipart fields `title` (first) then `file` (≤ 8 GB, streamed) → `{ videoId, title }`; put `videoId` into a video's `externalId`.
- Errors: `upload.*` (`unsupported_image`, `image_too_large`, `video_host_not_configured` 503, ...).

**Orders** (`/api/v1/admins/orders`)
- `GET ?status=&paymentMethod=&customerId=&q=&page=&pageSize=` → `PagedResult<AdminOrderResponse { id, code, status, paymentMethod, amountVnd, customerId, customerName?, customerEmail?, customerPhone?, createdAt, expiresAt, paidAt?, paidVia?, paidReason?, paidByStaffId?, paymentTransactionId?, items[{ kind, title, courseSlug, listPriceVnd, discountVnd, unitPriceVnd }] }>`
  `status`: `Pending, Paid, Expired, Cancelled` (effective status). `paymentMethod`: `BankTransfer, ContactChef, StaffCreated`. `paidVia`: `Webhook, Manual`.
- `POST /quote` `{ customerId, courseIds[] }` → `{ items[{ courseId, title, slug, status, listPriceVnd, discounts[{ includedCourseId, title, discountVnd, reason }], systemPriceVnd, alreadyOwned }], subtotalVnd }` (nothing saved; owned courses flagged and left out of the subtotal)
- `POST /` `{ customerId, items[{ courseId, unitPriceVnd? }], orderDiscountVnd?, orderDiscountReason?, note }` → 201 `AdminOrderResponse` (paid, access granted; now also `discountVnd`, `discountReason`, and items carry `discountReason`). Errors: 409 `order.already_owned`, 400 `order.total_not_positive`, `order.discount_too_large`, `order.price_out_of_range`, 409 `enrollment.already_active` on a race.
- `POST /{id}/mark-paid` `{ reason }` → order (grants access; 409 `order.already_paid`) · `POST /{id}/cancel` → order (409 `order.not_pending`)

**Staff and groups** (`staff.manage`)
- `GET /api/v1/admins/permissions` → `[{ code, name, group, sort }]`
- `GET /api/v1/admins/staff-groups` → `[{ id, name, description?, permissionCodes[] }]` · `POST` / `PUT /{id}` `{ name, description, permissionCodes[] }` · `DELETE /{id}` (204)
- `GET /api/v1/admins/staff?q=&isActive=&groupId=&page=&pageSize=` → `PagedResult<StaffAdminResponse { id, email, displayName, jobTitle?, role: "Admin"|"Staff", isActive, mustChangePassword, lastLoginAt?, groups[{ id, name }] }>`
- `POST /api/v1/admins/staff` `{ email, displayName, jobTitle, role, groupIds[] }` (the backend sets its default temporary password) → 201 · `PUT /{id}` `{ displayName, jobTitle, role, groupIds[], isActive }` (all fields; email cannot change)
- `POST /api/v1/admins/staff/{id}/reset-password` `{}` → 204
- Errors: `identity.email_taken`, `group_name_taken`, `unknown_group`, `unknown_permission`, `admin_only`, `cannot_change_self`, `default_password_not_set`, `user_not_found`, `group_not_found`.

**Stock** (`/api/v1/stock/`, plan 26; full shapes in `../chef-lan/docs/stock/plans/03`, `04`, `07`, `09`)
- `POST products/import/preview` multipart `file` · `POST products/import` multipart `file`, `trackedGroups` (repeated); shapes in stock plan 9. `ProductResponse.kiotVietCode`
- `GET products?q=&categoryId=&trackStock=` · `GET products/units` · `POST` / `PUT products/{id}` `{ code?, name, unit, categoryId?, salePriceVnd, shelfLifeDays?, trackStock }` · `DELETE`
- `GET` / `POST product-categories`, `PUT` / `DELETE product-categories/{id}` `{ name, sortOrder }` · the same for `shifts` `{ name, startTime, endTime }` ("HH:mm")
- Stock quantities are JSON numbers with up to 3 decimals (stock plan 11); show them with `formatQuantity`
- `GET batches?status=&mine=&page=&pageSize=` · `POST` / `PUT batches/{id}` `{ productId, quantity, note? }` · `DELETE` · `POST batches/{id}/approve` `{ quantity? }`
- `GET sessions/current` → `{ session }` · `POST sessions` `{ shiftId, counts }` · `PUT sessions/{id}/close` `{ lines, waste }` · `GET sessions?from=&to=` · `GET sessions/{id}`
- `GET kiotviet/sales?from=&to=&fromTime=&toTime=&categoryId=&uncategorized=&q=` (stock plan 12) · `GET kiotviet/sessions/{sessionId}/sales` · `GET kiotviet/status`, each with `sync`; shapes in stock plan 10
- `GET reports/summary?from=&to=` · `reports/differences?from=&to=&type=` · `reports/current-stock`
- Errors: `stock.*` codes (see `src/lib/api/errors.ts`); a concurrent save is 409 without a `code`.

**Errors**: `ProblemDetails { title, status, detail?, code? , errors? }`; validation 400 has
`errors: { "PriceVnd": ["..."] }` (PascalCase keys). 409 also comes from concurrent edits.

## Plans

Implement in order; each plan leaves the app building and usable.

| # | Plan | Status |
|---|---|---|
| 01 | [Foundations: router, query client, API client, types](plans/01-foundations.md) | done |
| 02 | [Staff auth: login, session, refresh, guard, change password](plans/02-auth.md) | done |
| 03 | [App shell: layout, navigation, shared UI states](plans/03-app-shell.md) | done |
| 04 | [Course list](plans/04-course-list.md) | done |
| 05 | [Course create / edit form](plans/05-course-form.md) | done |
| 06 | [Course actions: publish, unpublish, delete](plans/06-course-actions.md) | done |
| 07 | [Lessons: list, reorder, create / edit, delete](plans/07-lessons.md) | done |
| 08 | [Lesson videos: list, reorder, create / edit, delete](plans/08-lesson-videos.md) | done |
| 09 | [Uploads: video upload with progress, image upload for video thumbnails](plans/09-uploads.md) | done |
| 10 | [Logo](plans/10-logo.md) | todo |
| 11 | [Categories](plans/11-categories.md) | done |
| 12 | [Customers: list, detail, edit, deactivate](plans/12-customers.md) — needs backend B2 | done |
| 13 | [Customer invitations](plans/13-customer-invites.md) — needs backend B3 | done |
| 14 | [Customer access: grant / revoke courses and lessons](plans/14-customer-access.md) | done |
| 15 | [Included courses (shared modules)](plans/15-included-courses.md) — needs backend included-courses B1 | done |
| 16 | [Discount when granting a course](plans/16-grant-discounts.md) — needs backend included-courses B3 | done |
| 17 | [Course images (gallery) and WebP uploads](plans/17-course-images.md) — needs backend course-images B1 + B2 | done |
| 18 | [Orders](plans/18-orders.md) — needs backend payments plan 02 | done |
| 19 | [Shared modules](plans/19-shared-modules.md) — needs backend included-courses plan 04 | done |
| 20 | [Create an order for a customer](plans/20-create-order.md) — needs backend payments plan 03 | done |
| 21 | [Free orders](plans/21-free-orders.md) — needs backend payments plan 05 | done |
| 22 | [Customer province, required email, CSV import](plans/22-customer-province-csv.md) — needs backend customer-profile B1 | done |
| 23 | [Grant dialog: load more and select several at once](plans/23-grant-dialog-multi-select.md) | done |
| 24 | [Sign in through the BFF, menu and routes by permission](plans/24-bff-login-permissions.md) — needs backend stock plans 1, 2; deploy with stock plan 5 | done |
| 25 | [Staff accounts and permission groups](plans/25-staff-and-groups.md) — needs backend stock plans 1, 6 | done |
| 26 | [Stock screens: batches, shift, reports, catalog](plans/26-stock-screens.md) — needs backend stock plans 4, 7 | done |
| 27 | [Close form draft: keep typed values when leaving](plans/27-close-form-draft.md) | done |
| 28 | [Stock product images: catalog, picker, count forms](plans/28-product-image.md) — needs backend stock plan 8 | done |
| 29 | [KiotViet product import](plans/29-kiotviet-product-import.md) — needs backend stock plan 9 | done |
| 30 | [KiotViet sales screen and the KiotViet number on the close form](plans/30-kiotviet-sales.md) — needs backend stock plan 10 | done |
| 31 | [Fractional stock quantities, shown as 1,000,000.5](plans/31-fractional-quantities.md) — needs backend stock plan 11 | done |
| 32 | [KiotViet sales: time span and category filters](plans/32-kiotviet-time-category-filters.md) — needs backend stock plan 12 | done |
| 33 | [Two-level left menu: Khoá học, Nhà hàng, Quản lí chung](plans/33-grouped-menu.md) | done |
| 34 | [Import shows tracking changes; Admin deletes a shift](plans/34-import-tracking-and-shift-delete.md) — needs backend stock plan 13 | done |

Plans 12–14 depend on backend work in `../chef-lan/docs/customer-invitations/` (B1 email, B2 customers API, B3
invitations). 10 and 11 need no backend change and can be done first.

## Deployment

GitHub Actions (`.github/workflows/deploy.yml`) builds and rsyncs `dist/` to `/var/www/chef-lan-admin/releases/<sha>` and
switches `current`; nginx config and the one-time setup are in `deploy/`. The build takes no API URL (the BFF is on the same origin).

## Later (not planned yet)

- Nothing listed.
