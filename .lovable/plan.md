## WeaveTrack — Full App Build Plan

Build the full WeaveTrack dashboard shown in the reference image, with every sidebar item as a working page, plus separate Login and Registration pages.

### Auth
- Split current `/` into:
  - `/` → public landing redirect to `/login` if not signed in, or `/dashboard` if signed in.
  - `/login` → email/password + Google sign-in.
  - `/register` → sign-up with name, email, password, role selector (Society Officer / Weaver / Admin).
- Protected app routes under `_authenticated/`.
- `profiles` table (id, full_name, society_name, avatar_url) + `user_roles` table (enum: admin, officer, weaver) + `has_role()` security definer function. Auto-create profile + default role on signup via trigger.

### App shell (in `_authenticated/route.tsx`)
- Left sidebar with WeaveTrack logo, nav items (Dashboard, Receive Cotton Yarn, Yarn Distribution, Production Tracking, Weavers, Finished Products, Payments, Government Schemes, Reports & Analytics, Notifications, Settings), and bottom quote card.
- Top header with welcome message, society name, notifications bell, user profile.

### Pages (all functional, DB-backed with RLS)
1. **Dashboard** — 6 KPI cards, Production Progress stepper, Recent Work Orders table, Cotton Yarn Stock Overview, Monthly Production chart, Payments Overview donut, Top Weavers, Government Schemes list.
2. **Receive Cotton Yarn** — table + "Receive New Yarn" dialog (supplier, yarn type, count, weight, date, invoice).
3. **Yarn Distribution** — allocate yarn to weavers (weaver, yarn type, qty, date, purpose).
4. **Production Tracking** — work orders list with stage pipeline (Thread Winding → Warp Prep → Beam Prep → Threading → Weaving → Completed) and progress updates.
5. **Weavers** — CRUD list of weavers (name, code, phone, address, avatar, active status).
6. **Finished Products** — inventory of finished sarees/cloth ready for dispatch, mark dispatched.
7. **Payments** — weaver payments, government incentives, advances; record + list.
8. **Government Schemes** — list schemes, enrolled weaver counts, active toggle.
9. **Reports & Analytics** — monthly production chart, top weavers, payment breakdowns.
10. **Notifications** — list from `notifications` table, mark read.
11. **Settings** — profile update, society info, sign out.

### Database (single migration)
Tables (all with grants + RLS):
- `profiles`, `user_roles` (+ enum `app_role`, `has_role()`)
- `yarn_receipts`, `yarn_stock` (view or maintained totals)
- `weavers`
- `yarn_distributions`
- `work_orders` (+ enum stage), `work_order_events`
- `finished_products`
- `payments` (+ enum type: weaver/incentive/advance)
- `govt_schemes`, `scheme_enrollments`
- `notifications`
- Trigger: on new auth user → insert profile + default `weaver` role (admin can promote).

RLS: officers/admins can read/write society data; weavers see only their own rows.

### Design
- Colors: existing brand blue + accent orange. White surfaces, subtle borders.
- Sidebar: white background, active item pill in brand blue; bottom card dark navy.
- Charts: recharts (already available via shadcn chart or install).
- Icons: lucide-react.
- Fully responsive; sidebar collapses to sheet on mobile.

### Tech
- TanStack Start routes, `createServerFn` + `requireSupabaseAuth` for writes/reads.
- TanStack Query for data fetching.
- shadcn components: Button, Input, Label, Card, Table, Dialog, Select, Tabs, Badge, Progress, Avatar, DropdownMenu, Sheet, Sonner.
- Recharts for line/donut charts.

### Scope note
This is a large build (~15 route files, 1 big migration, shell, charts). I'll ship it in one pass; expect it to touch many files.
