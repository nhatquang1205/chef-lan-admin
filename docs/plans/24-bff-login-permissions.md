# Plan 24: sign in through the BFF (no tokens in the browser), menu and routes by permission

Why: the admin keeps staff tokens in `localStorage`, readable by any script on the page. The backend now has a BFF
(`ChefLan.Admin.Bff`) that keeps the tokens in an httpOnly cookie and forwards every call, and staff now have
permissions: a baker or a seller must not see the course screens. Backend: stock module plan 6, contract in
`../chef-lan/docs/stock/plans/02-admin-bff.md` ("API contract") and `01-staff-permissions.md` ("API contract").

## Decisions (confirmed)

| | |
|---|---|
| Backend | The admin calls only the BFF, same origin (`/api/...`). No token, no `Authorization` header, no refresh logic in the browser |
| Menu | Each item names the permission it needs and is hidden without it |
| No permission | Opening a route without the permission shows a "Bạn không có quyền xem trang này" page with a link home. Home (`/`) = the first menu item the user may open; with none, a "Tài khoản chưa được cấp quyền, liên hệ Admin" page |
| Temporary password | A user with `mustChangePassword` can only reach the change-password page (and logout) until they change it. UI only; the API does not enforce it |
| Deploy | Needs nginx sending `admin.bonbocon.com/api` to the BFF (backend stock plan 5). **Do not push this repo until that is live**; the main session coordinates |

## Build

1. **Dev setup**:
   - `vite.config.ts`: `/api` forwards to `VITE_DEV_API_TARGET ?? 'http://localhost:5060'` (the BFF, not the API).
     Keep `changeOrigin: true`; the browser's `Origin` (`http://localhost:5173`) is what the BFF checks, and it is
     allowed in its Development settings.
   - `.env.example`, README and CLAUDE.md: run the courses API (5059), the BFF (5060) and `npm run dev`.
2. **`src/lib/api/client.ts`**:
   - Drop `API_BASE` and `VITE_API_BASE_URL` (always same origin) and the `token` option.
   - Fetch with `credentials: 'same-origin'`.
   - Keep `ApiError` and the ProblemDetails parsing.
3. **`src/lib/api/admin.ts`**: `adminFetch` becomes a thin wrapper around `apiFetch`. On 401 with code
   `bff.not_signed_in` or `bff.session_expired` (or any 401), call the auth context's sign-out-locally, then rethrow.
   No retry and no refresh.
4. **`src/lib/api/uploads.ts`** (XHR, for progress): no `Authorization` header, same-origin URL, same 401 handling.
   Uploads still stream: do not read the file into memory.
5. **Auth** (`src/lib/auth/`):
   - Delete `session.ts` and `token.ts` (localStorage session, refresh lock).
   - On start, remove the old `localStorage` key, so old tokens do not linger.
   - `AuthProvider`:
     - Status `loading` -> `authenticated | anonymous`.
     - On mount, `GET /api/bff/me` gives the user or `anonymous`.
     - `login` -> `POST /api/bff/login`, which returns `{ user }`.
     - `logout` -> `POST /api/bff/logout`, then `anonymous`; on `anonymous`, clear `queryClient`.
     - Refetch `me` when the window regains focus if the last fetch was more than 5 minutes ago, so permission
       changes reach the menu.
     - Cross-tab: a `BroadcastChannel('cheflan-admin-auth')` message on login and logout makes other tabs refetch
       `me` (this replaces the storage-event sync).
   - Context exposes `user`, `status`, `login`, `logout`, `signOutLocally`, and `can(code: string): boolean`, which
     reads `user.permissions`.
   - `StaffResponse` type gains `permissions: string[]`.
   - `RequireAuth`: show a spinner while `loading`.
6. **Login and change password**:
   - `LoginPage`: map errors as now (invalid credentials, locked, rate limited).
   - `ChangePasswordPage` posts to `/api/v1/admins/auth/change-password` through the BFF. On success the BFF has ended
     the session: set `anonymous` and go to `/login` with the notice "Đã đổi mật khẩu, vui lòng đăng nhập lại".
   - Forced change: when `user.mustChangePassword`, every route under `RequireAuth` redirects to `/change-password`,
     and the layout shows only change password and logout.
7. **Permissions in the UI**:
   - `AppLayout` `NAV_ITEMS` gains `permission`:
     - Khóa học `courses.manage`
     - Danh mục `courses.manage`
     - Khách hàng `customers.manage`
     - Đơn hàng `orders.manage`
   - Shape the list so later plans add items: "Nhân viên" `staff.manage` (plan 25), and stock items (later plan).
     Filter by `can`.
   - New `RequirePermission({ code })` route wrapper renders `ForbiddenPage` without it. Wrap each route group in
     `App.tsx`: courses and lessons, categories, customers, orders.
   - `/` redirects to the first allowed item, or renders `NoAccessPage`.
8. **Deploy**: `.github/workflows/deploy.yml` stops passing `VITE_API_BASE_URL` (comment: the admin calls the BFF on
   its own origin). The GitHub variable `API_BASE_URL` can be deleted later. In `deploy/`, the nginx example gets the
   `/api/` location for the BFF from backend plan 5; leave a TODO pointing there if plan 5 is not written yet.
9. **Docs**: CLAUDE.md (auth section: BFF, cookie, no tokens, `can`, `RequirePermission`); `docs/spec.md` row 24 and
   the Decisions/API reference lines that mention tokens or `VITE_API_BASE_URL`.

## Done when

- `npm run lint` and `npm run build` pass.
- `grep -rn "localStorage\|Authorization\|refreshToken\|VITE_API_BASE_URL" src` finds only the old-key cleanup.
- With the courses API, the BFF and `npm run dev` running locally (`Smtp__Host=` empty on the API), curl through Vite:
  - `curl -i localhost:5173/api/bff/me` gives 401.
  - Login with a cookie jar and `Origin: http://localhost:5173` gives 200; then `/api/v1/admins/courses` gives 200.
- The main session checks in the browser: login, menu as Admin and as a baker-only account (no course items,
  "Không có quyền" on `/courses`, "chưa được cấp quyền" home), forced password change, logout, a video upload with
  progress, and a second tab following logout.
- Implementation notes added here.

## Implementation notes

Done 2026-12-24.

**Files.** New: `src/lib/auth/signOut.ts`, `src/components/{navItems.ts,RequirePermission.tsx}`,
`src/features/auth/{ForbiddenPage,NoAccessPage,HomePage}.tsx`. Deleted: `src/lib/auth/{session,token}.ts`. Changed:
`src/lib/api/{client,admin,uploads,types,errors}.ts`, `src/lib/auth/{AuthProvider.tsx,context.ts}`, `App.tsx`,
`AppLayout.tsx`, `LoginPage.tsx`, `ChangePasswordPage.tsx`, `vite.config.ts`, `.env.example`, `README.md`,
`.github/workflows/deploy.yml`, `deploy/{nginx.conf,README.md}`, `docs/spec.md`.

**Differences from the plan.**
- **`CLAUDE.md` is not updated** (step 9): the implementing agent may not change it on another agent's instruction. The
  main session has the proposed patch.
- After a password change the page calls `logout()` (not only "set anonymous"), so other tabs follow.
- `LoginPage` ignores `?next=/change-password`, which a logout from the forced page would otherwise leave behind.
- The query cache is also cleared when `me` returns a different user (another tab signed in as someone else).
- A network or 5xx error on a later `me` keeps the signed-in user; on the first one it shows the login page.
- Added Vietnamese messages for `bff.*` errors and for a 403 without a code.
- `deploy/nginx.conf` has only a TODO for `/api/`: backend plan 5 is not written.

**Verified.** `pnpm lint` and `pnpm build` pass; the `grep` finds only the old-key cleanup. Through Vite, against the
courses API and BFF built from backend `5730ff5` (ports 5159/5160): `me` without a cookie 401; Admin login 200 with all
permissions, then courses, categories, customers, orders 200; a baker (`stock.production.write` only,
`mustChangePassword`) gets 403 on courses; wrong current password 400 (stays signed in), change 204 and `me` then 401;
logout 204 and `me` then 401. An image upload reached the API through the proxy (503: storage not configured there).
The curl run used temporary `@example.com` accounts inserted into the local database.

**Not verified.** Anything in a browser (the list under "Done when"), a successful image or video upload, nginx.
