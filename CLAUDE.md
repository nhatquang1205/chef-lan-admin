# CLAUDE.md

Admin web app for chef Lan's cooking courses (brand "Bon Bocon"). Staff use it to manage courses,
lessons and lesson videos. It talks only to the admin BFF in `../chef-lan` (`ChefLan.Admin.Bff`), which forwards
`/api/v1/admins/**` to the courses API with the staff token. The customer site is a separate repo, `../chef-lan-web`.

**Work is planned in `docs/`.** Read `docs/spec.md` first (decisions, API reference, status table), then
implement **one plan from `docs/plans/` at a time, in order**. When a plan is done, tick it in the status
table in `docs/spec.md` and note anything that changed. Do not start the next plan in the same change.

## Stack

Vite 8 + React 19 + TypeScript (SPA, no SSR) · Tailwind CSS v4 (`@tailwindcss/vite`, no config file) ·
shadcn/ui (`radix-nova` style, lucide icons) · pnpm · oxlint.

Libraries added by the plans (do not swap them without updating `docs/spec.md`): `react-router` (routing),
`@tanstack/react-query` (server state), `react-hook-form` + `zod` (forms), `sonner` (toasts),
`@dnd-kit/*` (reordering).

## Commands

```bash
pnpm install
pnpm dev            # http://localhost:5173, /api proxied to the BFF on http://localhost:5060
pnpm build          # tsc -b && vite build -> dist/
pnpm lint           # oxlint (src/components/ui is generated and ignored)
pnpm dlx shadcn@latest add <component>   # add a shadcn component into src/components/ui
```

The backend must be running: in `../chef-lan`, `docker compose up -d`, then `make run` (courses API, :5059, with
`Smtp__Host=` empty) and `dotnet run --project src/ChefLan.Admin.Bff` (BFF, :5060). The seeded admin is `admin@cheflan.local`; its password is the backend's
`Seed:AdminPassword` user-secret (ask the user, never hard-code it).

## Conventions

- **UI text is Vietnamese only.** No i18n library; write strings inline. Code, comments and identifiers in English.
- `@/` is `src/`. Layout: `src/lib/api/` (client, types, one file of calls per resource), `src/lib/auth/`,
  `src/features/<resource>/` (pages, forms, hooks for one resource), `src/components/` (shared app
  components), `src/components/ui/` (shadcn, generated, edit only when necessary).
- **Types for API data are hand-written** in `src/lib/api/types.ts` from the backend contracts. Enums arrive as
  **strings** (`"Draft"`, `"Published"`), ids as numbers, money as plain numbers of VND (no decimals).
- All server data goes through TanStack Query; invalidate the affected queries after a mutation instead of
  patching caches by hand.
- Errors from the API are RFC 7807 `ProblemDetails` with an extra `code` (e.g. `course.no_published_lesson`).
  Validation failures (400) also carry `errors: { Field: [messages] }` with **PascalCase** field names. Map
  them onto form fields; show other errors in a toast. Never show raw English server messages when a
  Vietnamese one exists for that `code` (see `src/lib/api/errors.ts` once Plan 01 lands).
- **Required fields** show a red asterisk: use `FieldLabel` (`src/components/FieldLabel.tsx`, `required` prop) instead of
  `Label`, derived from the zod schema (mark conditional requirements only while they apply). Form `Field` helpers
  forward a `required` prop to it.
- **Heights:** buttons, inputs and selects all use the shadcn default (`h-8`); do not mix `size="sm"`/`lg` with
  neighbours (`sm` is for table-row and inline helper buttons). Status badges in page headers next to buttons use
  `StatusBadge` (`src/components/StatusBadge.tsx`, h-8); table and list badges stay the small `Badge`.
- Keep it simple: no global state library, no generated API client, no SSR, no tests framework unless a plan
  asks for one.

## Auth and permissions

- The browser holds **no token**: the BFF keeps them in an httpOnly cookie, refreshes them, and every call is
  same-origin. Never add an `Authorization` header, token storage or refresh logic here.
- `AuthProvider` (`src/lib/auth/`) gets the user from `GET /api/bff/me` (again on window focus after 5 minutes, and
  when another tab signs in or out, over `BroadcastChannel`). A 401 from `adminFetch` or an upload signs out locally.
- `useAuth().can(code)` reads `user.permissions`; a UI hint only, the API enforces each endpoint.
- A new screen goes inside a `RequirePermission` route group in `App.tsx`, and a new menu item in
  `src/components/navItems.ts` with its `permission` (`/` opens the first one the user may see).
- `mustChangePassword` confines the user to `/change-password` (UI only).

## Deployment

Static files only: `.github/workflows/deploy.yml` builds, rsyncs `dist/` to the VPS and flips a `current` symlink;
nginx (`deploy/nginx.conf`) serves the admin on `admin.bonbocon.com` and must send `/api/` there to the BFF (backend
stock plan 5; do not deploy before it is live). Setup steps: `deploy/README.md`.

## Things that bite

- **PUT replaces the whole resource** (course, lesson, video). Always send every field from the loaded
  record, not only the edited ones, or omitted fields are cleared (e.g. a course thumbnail).
- **Reorder endpoints take the complete ordered id list** of the parent's live children, or answer 400
  `order.mismatch`.
- VND must be whole numbers; the API rejects `150000.5`.
- Video uploads can be gigabytes: send them with `XMLHttpRequest` (for progress) as multipart with the
  `title` field **before** the `file` field, never read the file into memory.
