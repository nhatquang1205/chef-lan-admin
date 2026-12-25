# Plan 25: staff accounts and permission groups

Why: bakers and sellers need staff accounts with the right permissions, and today the only way to make one is the
backend seeder. The backend has the endpoints (backend stock plan 1, plus plan 6 for the default temporary password);
this plan adds the screens. Whoever holds `staff.manage` (Admin always) uses them.

## Decisions (confirmed)

| | |
|---|---|
| Menu | **One** item "Nhân viên" (`staff.manage`, icon `UserCog`) at `/staff`, with two tabs: "Nhân viên" and "Nhóm quyền". The tab is in the URL (`/staff`, `/staff?tab=groups`) |
| Staff form | **Dialog** from the list (create and edit), like categories |
| Temporary password | **No password field.** The backend uses its default temporary password (backend plan 6). The dialogs say so: "Tài khoản dùng mật khẩu tạm mặc định của hệ thống và phải đổi mật khẩu khi đăng nhập lần đầu." Same for "Đặt lại mật khẩu" |
| Groups | Dialog with name, description and the permission checkboxes, grouped by the permission's `group` and ordered by `sort` (from `GET /permissions`, never hard-coded) |

## API (backend `chef-lan/docs/stock/plans/01-staff-permissions.md` and `06-default-temporary-password.md`)

All through the BFF, `staff.manage`:

- `GET /api/v1/admins/permissions` -> `[{ code, name, group, sort }]`.
- `GET /api/v1/admins/staff-groups` -> `[{ id, name, description, permissionCodes[] }]`; `POST`, `PUT /{id}` with
  `{ name, description, permissionCodes[] }`; `DELETE /{id}` (204, soft, removes memberships).
- `GET /api/v1/admins/staff?q&isActive&groupId&page&pageSize` -> `PagedResult<StaffAdminResponse>`.
- `POST /api/v1/admins/staff` `{ email, displayName, jobTitle, role, groupIds[] }` (no `temporaryPassword`) -> 201.
- `PUT /api/v1/admins/staff/{id}` `{ displayName, jobTitle, role, groupIds[], isActive }`: **send every field**
  (`isActive` missing is a 400). Email cannot change.
- `POST /api/v1/admins/staff/{id}/reset-password` `{}` -> 204.
- `StaffAdminResponse { id, email, displayName, jobTitle, role: "Admin"|"Staff", isActive, mustChangePassword,
  lastLoginAt, groups: [{ id, name }] }`.

Error codes to translate in `src/lib/api/errors.ts`:

| code | Vietnamese |
|---|---|
| `identity.email_taken` | Email này đã có tài khoản nhân viên. |
| `identity.group_name_taken` | Đã có nhóm quyền tên này. |
| `identity.unknown_group` | Nhóm quyền không tồn tại (có thể vừa bị xoá). Tải lại trang. |
| `identity.unknown_permission` | Quyền không hợp lệ. Tải lại trang. |
| `identity.admin_only` | Chỉ Admin mới thao tác được với tài khoản Admin. |
| `identity.cannot_change_self` | Bạn không thể tự khoá tài khoản hoặc đổi vai trò của chính mình. |
| `identity.default_password_not_set` | Máy chủ chưa cấu hình mật khẩu tạm mặc định. Liên hệ quản trị hệ thống. |

## Build

1. `src/lib/api/types.ts` and `src/lib/api/staff.ts`: the types above and one function per endpoint, through
   `adminFetch` like the other files.
2. `src/components/navItems.ts`: add `{ to: '/staff', label: 'Nhân viên', icon: UserCog, permission: 'staff.manage' }`
   last. `App.tsx`: a `RequirePermission code="staff.manage"` group with `/staff`.
3. `src/features/staff/StaffPage.tsx`: `PageHeader` "Nhân viên" and shadcn `Tabs` driven by `?tab=`.
4. **Staff tab** (`StaffTab.tsx`), like `CustomersPage`:
   - Filters in the URL: search `q` (debounced like customers), status (Tất cả / Đang hoạt động / Đã khoá), group
     (from the groups query). Paged, 20 per page.
   - Columns: name (with job title under it, muted), email, role badge (Admin / Nhân viên), groups (small badges, "—"
     when none), status badge (Đang hoạt động / Đã khoá; plus "Chờ đổi mật khẩu" when `mustChangePassword`), last
     sign-in (`formatDateTime`, "Chưa đăng nhập" when null).
   - Button "Thêm nhân viên" opens the dialog; clicking a row opens it in edit mode.
5. **`StaffDialog.tsx`** (react-hook-form + zod, `FieldLabel` with required stars):
   - Fields: email (create only; read-only text in edit), display name, job title (optional), role (Select: Nhân viên /
     Admin), groups (checkbox list of all groups with their names; may be empty), active (Switch, edit only).
   - Role: the "Admin" option is shown only when the signed-in user's `role` is `Admin`. Editing an Admin account as a
     non-Admin: every field read-only and a line "Chỉ Admin mới sửa được tài khoản Admin."
   - Editing **yourself** (`user.id === staff.id`): role and active disabled, with the hint "Không thể tự đổi vai trò
     hoặc tự khoá tài khoản."
   - Below the groups, a read-only "Quyền hiệu lực" line: the union of the ticked groups' permission names (from the
     groups and permissions queries), or "Toàn bộ quyền" when the role is Admin, or "Chưa có quyền nào".
   - The temporary-password sentence from the decisions, on create.
   - Edit mode footer: "Đặt lại mật khẩu" (opens `ConfirmDialog`: "Đặt lại mật khẩu cho {name}? Tài khoản sẽ bị đăng xuất
     khỏi mọi phiên và phải đăng nhập bằng mật khẩu tạm mặc định rồi đổi mật khẩu."), hidden when editing yourself (use
     "Đổi mật khẩu" instead) and for an Admin account when you are not Admin.
   - Save: toast "Đã tạo tài khoản" / "Đã lưu", invalidate the staff list. 400 field errors onto fields; other codes via
     the table above.
6. **Groups tab** (`GroupsTab.tsx`): table of groups: name, description, number of permissions (no member count: the
   API has none, and one staff query per group is too many calls). Button "Thêm nhóm quyền"; row click
   opens `GroupDialog.tsx`: name, description, the permission checkboxes in sections by `group` (a section header with a
   "chọn tất cả" checkbox for that section). Delete button in the edit dialog with `ConfirmDialog` ("Xoá nhóm {name}?
   Nhân viên trong nhóm sẽ mất các quyền của nhóm này ở lần làm mới phiên tiếp theo (tối đa 15 phút).").
   After save or delete invalidate groups and the staff list.
7. A note under the tabs, muted: "Thay đổi nhóm hoặc quyền có hiệu lực khi nhân viên làm mới phiên, tối đa 15 phút."
8. `docs/spec.md`: row 25, API reference lines for the staff endpoints; CLAUDE.md nothing unless a convention changed.

## Done when

- `pnpm lint` and `pnpm build` pass.
- Against the local backend (courses API with backend plan 6 and the user-secret `Staff:DefaultTemporaryPassword`
  set, BFF on 5060, `Smtp__Host=` empty), in the browser at 1280 px and 375 px:
  - as the seeded Admin: create a group with two stock permissions; create a staff account (`@example.com`) in it; the
    list shows it with "Chờ đổi mật khẩu"; edit its groups; deactivate and reactivate; reset its password; filter by
    group and status; search.
  - sign in as that account in another browser profile: forced password change with the default password, then only the
    menu items its permissions allow (none of the course ones), no "Nhân viên".
  - as a non-Admin with `staff.manage`: no "Admin" role option; an Admin row opens read-only.
  - editing yourself: role and active disabled.
  - delete the test group.
- Implementation notes added here.

## Implementation notes

Done as planned.

**Files**: new `src/lib/api/staff.ts` and `src/features/staff/` (`StaffPage`, `StaffTab`, `StaffDialog`, `GroupsTab`,
`GroupDialog`); changed `src/lib/api/types.ts`, `src/lib/api/errors.ts`, `src/components/navItems.ts`, `src/App.tsx`,
`docs/spec.md`.

**Differences from the plan**
- `errors.ts` also translates `identity.user_not_found` and `identity.group_not_found` (deleted by someone else), so
  no English message shows.
- A section's "chọn tất cả" checkbox is ticked only when every permission in it is ticked (no half-ticked state).
- `docs/spec.md`: also removed the two lines saying staff management was not in scope.

**Verified**: `pnpm lint`, `pnpm build`. A scripted run (headless Chrome through `playwright-core` installed outside the
repo) against a courses API and BFF built from backend commit `05d07c6`, on ports 5159/5160, app on 5174, local
database: every "Done when" item, the tab in the URL, duplicate email and group name messages, and no console errors,
at 1280 px; at 375 px no page overflow on the list, both tabs and both dialogs (the tables scroll sideways inside their
card, as the other lists do). The login rate limit was raised for that API process only.
- The local seeded Admin still has `mustChangePassword`, so its password was left alone: the run used a new
  Admin-role test account. The test `@example.com` accounts stay in the local database, deactivated (there is no
  delete); the test groups were deleted.
- The seller "has only the menu items its permissions allow" shows as an empty menu: stock screens do not exist yet.

**Not checked**: a real phone or a browser other than Chrome.
