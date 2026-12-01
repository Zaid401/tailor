# TailorDesk

Customer, measurement and order management for a men's tailoring shop — a digital
replacement for the paper customer register and measurement notebook.

**Stack:** Next.js 16 (App Router, Server Components, Server Actions) · React 19 · TypeScript ·
Tailwind CSS 4 · shadcn/ui · React Hook Form + Zod · Supabase (Postgres, Auth, RLS, Storage) · pdf-lib

---

## What it does

| Area | Highlights |
| --- | --- |
| **Customers** | Register with Indian mobile validation (`+91 98765 43210`, `098765…` all normalise to 10 digits). Duplicate mobile numbers are caught as you type and link to the existing profile. Search by mobile, name or customer code (`C-0012`), date filters, sorting, pagination. |
| **Measurements** | 10 garment types with garment-specific fields; custom garments with your own field names. Inches by default, decimals allowed, nothing forced. **Every save is a new version**: earlier versions are never overwritten. "Copy previous" prefills a new version without touching the original. Correcting a record writes an immutable change log. |
| **Customer profile** | Latest values of every garment are on screen at once (the walk-in case: search mobile → profile → measurements in seconds), with older versions one click away. |
| **Printing** | A4 measurement slip laid out like a register page, with shop letterhead and logo. Print one garment, or every garment's latest slip for a customer. Real PDF download (generated server-side). |
| **Orders** | Linked to a measurement record that must belong to the same customer (enforced in the database). Advance recorded as the first payment in the same transaction. Multiple payments; balance = total − payments; overpayment is impossible. Status track: Pending → In progress → Ready → Delivered (or Cancelled). |
| **Global search** | `Ctrl K` or `/` anywhere: mobile number first, then customer code, order number (`#1001`) and name. |
| **Dashboard** | All figures come from the database (one RPC): customers, new this month, orders, open, delivered, due this week, overdue, balance to collect. |
| **Settings** | Shop name, owner, phone, address, logo and default unit — used on printed slips. |

---

## Quick start (local Supabase)

Requirements: Node 20.9+, Docker Desktop running.

```bash
npm install
npx supabase start              # starts Postgres/Auth/Storage locally and applies supabase/migrations
cp .env.example .env.local      # then fill in the values printed by `npx supabase status`
npm run provision:admin         # creates the owner account (idempotent)
npm run dev                     # http://localhost:3000
```

For local development, `.env.local` takes the **API URL**, the **anon key** and the **service role
key** that `npx supabase status` prints. The initial owner is read from `ADMIN_EMAIL` /
`ADMIN_PASSWORD` in `.env.local`. The password is never in app code.

Re-running `npm run provision:admin` never creates a duplicate user. To change the owner's password,
update `.env.local` and run `npm run provision:admin -- --reset-password`.

## Deploying with a hosted Supabase project

These steps need your Supabase dashboard and cannot be done from this repository:

1. Create a Supabase project and link it: `npx supabase link --project-ref <ref>`.
2. Apply the schema: `npx supabase db push` (runs everything in `supabase/migrations`).
3. **Authentication → Sign In / Providers → turn off "Allow new users to sign up".** There is no public
   registration in the app. Locally, `supabase/config.jsonc` already disables it.
4. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in your hosting provider.
   Do **not** add the service role key to the web app's environment. It isn't needed there.
5. Run `npm run provision:admin` once from a trusted machine, with the hosted URL and service role
   key in `.env.local`.
6. Under **Authentication → URL Configuration**, set the Site URL to your deployed domain.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` / `build` / `start` | Next.js |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |
| `npm run provision:admin` | Create (or with `--reset-password`, update) the owner account |
| `npm run db:types` | Regenerate `src/types/database.ts` from the local database |
| `npm run test:db < supabase/tests/integrity.sql` | Database integrity and RLS test suite (rolled back, leaves no data) |

---

## Project structure

```
src/
  app/
    (auth)/login/                 Sign-in page (no public sign-up)
    (dashboard)/                  Authenticated app shell: sidebar + header
      dashboard/ customers/ measurements/ orders/ settings/
    (print)/print/                Chrome-free printable slips
    api/search/                   Global search (customers + orders)
    api/measurements/[id]/pdf/    PDF download of one slip
    api/customers/[id]/measurements-pdf/
  components/
    common/        Design-system pieces: Panel, PageHeader, EmptyState, badges, filters, dialogs
    layout/        Sidebar, header, global search, mobile nav
    customers/ measurements/ orders/ settings/
    ui/            shadcn/ui primitives
  lib/
    supabase/      Browser, server and proxy clients (@supabase/ssr)
    data/          Server-only queries (read models)
    actions/       Server Actions (all mutations; validated with Zod)
    validations/   Zod schemas shared by forms and actions
    garments.ts    Garment catalogue: which fields each garment has
    pdf/           PDF slip renderer
  proxy.ts         Session refresh + route protection (Next 16's replacement for middleware)
supabase/
  migrations/      Schema, triggers, RLS, views, RPCs, storage policies
  tests/           SQL integrity & RLS tests
scripts/
  provision-admin.ts
```

## Data model and integrity

- `profiles`, `shop_settings`: created automatically by a trigger when an auth user is created.
- `customers`: unique mobile per owner, sequential codes (`C-0001`).
- `measurement_records`: `measurements` is a JSONB array of `{ key, label, value }`. Labels are snapshotted, so later
  changes to field names never alter history. `version_number` is assigned per customer + garment by a trigger.
  Records cannot be deleted (no RLS delete policy), and customer, garment and version are immutable.
- `measurement_audit_logs`: append-only. Written by a trigger whenever a record is corrected.
- `orders`: sequential numbers (`#1001`). A composite FK `(measurement_record_id, customer_id)` makes it impossible
  to attach another customer's measurements. Delivery date cannot be before the order date.
- `order_payments`: a trigger locks the order row and rejects any payment that would exceed the total. The
  order total can't be reduced below what has been paid.
- Read models (`customer_overview`, `measurement_overview`, `order_overview`) are `security_invoker` views, so
  RLS still applies to them.

## Security

- Every table has RLS; owners can only read or write rows where `user_id = auth.uid()`. Composite foreign keys
  `(…, user_id)` stop rows from linking across owners even with a crafted request. `anon` has no access.
- `proxy.ts` refreshes the session and redirects signed-out users to `/login`. Every page and Server Action
  verifies the user again server-side (`getUser()`), and every input is re-validated with Zod on the server.
- The service role key is read **only** by `scripts/provision-admin.ts`. App code never imports it.
- Logos live in a public bucket (they're printed), but owners can write only to their own folder. SVG is not
  accepted.
- Destructive actions need confirmation. Deleting a customer with history requires typing `delete`.
- `supabase/tests/integrity.sql` checks isolation between two owners across tables, views and RPCs, as well as
  versioning, audit logging, payment limits and anonymous lock-out.

## Design notes

Palette: background `#F8F8F6`, text `#202522`, accent `#315C49`, secondary `#738A79`, borders `#E8EAE7`.
Inter, tabular numerals for every figure, hairline borders, a 6px radius, almost no shadows. Status uses small
coloured dots rather than filled pills. Tables are the primary surface. Figures sit in one ruled strip
instead of separate cards.
#   t a i l o r  
 