# Driver CRM — Plan

**Status:** Draft, waiting for approval · **Date:** 2026-12-17 · **Owner:** Iskandar

This plan reflects the answers given on 2026-12-17. Research behind each decision is in [`RESEARCH.md`](./RESEARCH.md); the big decisions are in [`adr/`](./adr) as *Proposed* ADRs. Nothing here is built yet.

---

## 1. What changed after your answers

| Topic | Original brief | Now |
|---|---|---|
| Companies | Isola, 2131, AKM as separate tenants | **One shared recruiting workspace.** A driver enters the base with no company and is later assigned to a **carrier**: 2131 Transportation, AKM or C&D Small (editable list). Every recruiter sees every driver. |
| Org switcher | Required | Not shown while there is one workspace. The schema still keeps `workspace_id` on every row (RLS boundary, future-proof), so a second workspace later is a data change, not a rewrite. |
| Sign-in | Google + magic link | **Email + password**, invite only. Public sign-up is off. |
| Duplicate re-applies | Append notes | **Driver record is not changed.** The import shows "Already applied · <status> · <recruiter> · <carrier>" with a "View history" link, and a single `re_applied` event is added to the timeline (so you can see they came back). |
| Endorsements | — | Replaced by **Load type**: Amazon only · Power only · Mixed (see §4 and RESEARCH.md §1). |
| Screenshots | Keep | **Deleted automatically 15 days after upload.** Extracted data stays. |
| Timezone | — | One workspace timezone, default `America/Chicago` (Central), changeable in Settings. |

---

## 2. Architecture at a glance

```
Browser (Next.js 16 RSC + client islands)
  │  ① upload image directly to Supabase Storage (signed upload URL, bypasses Vercel 4.5 MB body limit)
  │  ② call server action extractImportItem(itemId)  ── one call per image, max 3 in parallel
  ▼
Vercel (Server Actions / Route Handlers, Node runtime)
  │  lib/extraction/  ── download image → Claude vision → Zod → normalize phone → match base
  │  lib/dedup/       ── phone (E.164) → email → conflict
  │  lib/sheets/      ── Google Sheets import/export (user's short-lived token)
  ▼
Supabase: Postgres (RLS on every table) · Auth (email+password) · Storage (private bucket) · Realtime
Daily Vercel cron → purge screenshots older than 15 days
```

Key choices (details in ADRs):
- **ADR-0001** Supabase (Pro) + Vercel (Pro). Hosted, managed, one global database.
- **ADR-0002** `workspace_id` + RLS via a `security definer` helper; carriers are an attribute, not a tenant.
- **ADR-0003** Per-image synchronous extraction driven by the browser, state persisted in `import_items`. No queue needed at 50–100 images/day. Model is an env var.
- **ADR-0004** Dedup in the database: unique `(workspace_id, phone_e164)` and `(workspace_id, lower(email))`; inserts use `ON CONFLICT`.
- **ADR-0005** Google Picker + `drive.file` scope only; no stored Google refresh tokens.
- **ADR-0006** Postgres `pg_trgm` GIN index + keyset pagination; no external search engine.

---

## 3. Folder structure

```
app/
  (auth)/login, (auth)/accept-invite/[token], (auth)/reset-password
  (app)/layout.tsx                 # frosted top bar + left rail
  (app)/drivers/page.tsx           # grid + drawer (?driver=<id>)
  (app)/import/page.tsx            # drop zone + review
  (app)/import/[batchId]/page.tsx  # review a batch (resumable)
  (app)/dashboard/page.tsx
  (app)/settings/{team,statuses,carriers,workspace,google}/page.tsx
  (app)/help/page.tsx              # "How to use" for recruiters
  brand/page.tsx                   # 3×3 brand board
  api/cron/purge-screenshots/route.ts
proxy.ts                           # Next 16 request proxy (auth session refresh)
lib/
  supabase/{server,client,admin}.ts
  auth/require.ts                  # requireMember(role) used by every server action
  extraction/{index,prompt,schema,claude,normalize}.ts
  dedup/{match,merge}.ts
  phone/normalize.ts
  sheets/{cells,import,export}.ts
  search/{filters,cursor}.ts
  rate-limit.ts
  activities.ts
components/ui/…                    # restyled shadcn primitives
components/{drivers,import,dashboard,brand}/…
styles/tokens.css                  # single source of design tokens
supabase/migrations/*.sql
supabase/tests/*.sql               # pgTAP RLS tests
supabase/seed.sql                  # ~40 clearly fake drivers
tests/unit, tests/e2e, tests/fixtures/
docs/PLAN.md, BRAND.md, RESEARCH.md, adr/, reviews/
```

Tailwind note: Tailwind 4 configures themes in CSS (`@theme`) rather than `tailwind.config.js`. Tokens live once in `styles/tokens.css` and are exposed to Tailwind with `@theme inline`, so the "no hex in components" rule still holds. No separate `tailwind.config` file is needed.

---

## 4. Database schema (proposed)

All tables: `id uuid pk default gen_random_uuid()`, `created_at`, `updated_at` (trigger), `created_by`, `updated_by` where a user writes it. RLS enabled on **every** table; no table is readable by `anon`.

| Table | Purpose / key columns |
|---|---|
| `workspaces` | `name`, `slug`, `timezone` (default `America/Chicago`), `screenshot_retention_days` (15) |
| `profiles` | `user_id` → `auth.users`, `full_name`, `phone` |
| `memberships` | `workspace_id`, `user_id`, `role` enum `owner/admin/recruiter`, unique `(workspace_id,user_id)` |
| `invitations` | `workspace_id`, `email`, `role`, `token_hash`, `expires_at`, `accepted_at`, `invited_by` |
| `carriers` | `workspace_id`, `name` (2131 Transportation, AKM, C&D Small), `is_active` |
| `statuses` | `workspace_id`, `label`, `color` (token name), `position`, `category` enum `open/won/lost` |
| `drivers` | see below |
| `import_batches` | `kind` enum `screenshot/text/sheet`, `source_name`, `initial_status_id`, `assigned_recruiter_id`, `carrier_id`, `state`, counts |
| `import_items` | `batch_id`, `storage_path`, `mime`, `bytes`, `sha256`, `state` enum `uploaded/reading/ready/failed/saved`, `error`, `extracted jsonb`, `model`, `input_tokens`, `output_tokens`, `image_deleted_at` |
| `activities` | `driver_id`, `actor_id`, `kind` enum (`created, imported, re_applied, status_changed, assigned, carrier_changed, note, call, sms, contacted, follow_up_set, field_updated`), `payload jsonb`. **Append-only**: no UPDATE/DELETE policy. |
| `saved_views` | `user_id`, `name`, `filters jsonb`, `sort jsonb`, `is_shared` |
| `sheet_exports` | `user_id`, `spreadsheet_id`, `name`, `last_filters jsonb`, `last_exported_at` |
| `ai_usage` | per-user rolling counter for rate limiting + cost tracking |

**`drivers`**

| Column | Type | Note |
|---|---|---|
| `workspace_id` | uuid | RLS boundary |
| `full_name` | text | |
| `phone_e164` | text null | normalized `+1XXXXXXXXXX` |
| `phone_raw` | text | what the screenshot said |
| `email` | text null | stored as entered; matched on `lower(email)` |
| `driver_type` | enum `owner_operator / company_driver / unknown` | |
| `cdl_class` | enum `A / B / none / unknown` | |
| `load_type` | enum `amazon_only / power_only / mixed / unknown` | replaces "endorsements" |
| `experience` | text | as written ("3 yrs OTR") |
| `experience_months` | int null | parsed when unambiguous, for filtering |
| `location` | text | free text |
| `state` | char(2) null | parsed US state |
| `equipment` | text | |
| `notes` | text | |
| `status_id` | fk `statuses` | |
| `recruiter_id` | fk user, null = unassigned | |
| `carrier_id` | fk `carriers`, null = not assigned yet | |
| `source` | text | "Facebook lead form", "Indeed", … |
| `last_contacted_at` | timestamptz null | |
| `follow_up_on` | date null | a **date**, interpreted in workspace timezone |
| `search_text` | text generated | name + phone digits + email + location + notes, lowercased |
| `deleted_at` | timestamptz null | soft delete |

Indexes: unique `(workspace_id, phone_e164) where phone_e164 is not null`; unique `(workspace_id, lower(email)) where email is not null`; GIN `gin_trgm_ops` on `search_text`; btree `(workspace_id, created_at desc, id)`, `(workspace_id, status_id)`, `(workspace_id, recruiter_id)`, `(workspace_id, follow_up_on)`, `(workspace_id, carrier_id)`. Uniques intentionally include soft-deleted rows, so a deleted driver who re-applies is found and restored instead of duplicated (ADR-0004).

---

## 5. Phases

Each phase ends with: lint + typecheck + tests green, `docs/reviews/phase-N.md`, and a "what to click" list for you.

| Phase | Scope | Exit criteria |
|---|---|---|
| **0 · Setup** | Next 16 + TS strict, Tailwind 4, shadcn restyled, ESLint, Vitest, Playwright, local Supabase via Docker, GitHub Actions CI | `npm run check` green in CI |
| **1 · Foundation + brand** | Migrations above, RLS + pgTAP tests, invite-only email/password auth, team/statuses/carriers settings, seed (40 fake drivers), `BRAND.md`, SVG logo set, `/brand` board, tokens, app shell | You log in, invite a recruiter, see seeded drivers; RLS tests pass |
| **2 · Screenshot import** | Drop/pick/**Ctrl+V** paste/text paste, signed uploads, `lib/extraction`, Zod + one retry, E.164, dedup, review screen with side-by-side image, batch settings, live progress pills, rate limit, 15-day purge cron | Screenshot → reviewed drivers in < 30 s; duplicate popup works |
| **3 · Drivers workspace** | Grid (virtualized), search, filters, sort, keyset pagination, saved views, inline status, keyboard nav, bulk actions, detail drawer, timeline, follow-ups, realtime, mobile cards | 50k-driver seed: list < 300 ms server time |
| **4 · Dashboard** | Funnel, new leads/day & week, per-recruiter table, per-carrier counts, "Today" panel | Numbers match SQL spot checks |
| **4b · Google Sheets** | Picker + `drive.file`, column mapping UI, preview, dedup, import; export to new/same sheet as RAW text; CSV download | Old sheet with numeric/scientific phones imports correctly |
| **5 · Seams only** | `lib/extraction` callable without a browser (Telegram), outbound webhook hook points for monday.com, `activities` kinds for RingCentral | Documented interfaces, no UI |

**In-app "How to use"** page ships with Phase 3 and is updated in 4/4b.

---

## 6. Testing

- **Unit (Vitest):** phone normalization (10-digit, `+1`, `1-`, `(555)`, dots, extensions, letters, scientific notation from Sheets, garbage), dedup matcher (phone hit, email hit, phone/email pointing to two different drivers = conflict), AI parser (valid, invalid JSON, missing/extra fields, invented placeholders like "N/A"), Sheets cell → text.
- **RLS (pgTAP, `supabase test db`):** non-member can't select/insert/update; recruiter can't change roles or delete memberships; activities can't be updated/deleted; workspace B user can't see workspace A rows (a second workspace exists in tests only).
- **E2E (Playwright):** sign in → import 2 fixture screenshots → review → save; second import flags duplicate; status change appears in a second browser context via realtime.
- **Fixtures:** 3 fake screenshots generated from HTML (Facebook-style lead list, chat message, call log) until you send real anonymized ones.

---

## 7. Accounts, keys, monthly cost (estimate)

| Service | Why | Plan | ≈ Cost |
|---|---|---|---|
| Supabase | DB, auth, storage, realtime | **Pro** (Free pauses after a week of inactivity; no daily backups) | $25/mo |
| Vercel | Hosting | **Pro** (Hobby is for non-commercial use only) | $20/mo per deploying member |
| Anthropic API | Screenshot reading | pay-as-you-go | **$2–$90/mo** depending on model (ADR-0003) |
| Resend (or any SMTP) | Invite/reset emails (Supabase's built-in mailer is heavily rate-limited) | Free tier | $0 |
| Google Cloud project | Sheets bridge (Picker + OAuth client) | Free | $0 |

`.env.example` will list: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (server only), `ANTHROPIC_API_KEY`, `EXTRACTION_MODEL`, `CRON_SECRET`, `NEXT_PUBLIC_GOOGLE_CLIENT_ID`, `NEXT_PUBLIC_GOOGLE_API_KEY`, `NEXT_PUBLIC_GOOGLE_APP_ID`. The README will say exactly where each one comes from.

---

## 8. Risks

| Risk | Mitigation |
|---|---|
| AI misreads a phone digit | Review screen is mandatory; phone shown in mono next to the image; invalid numbers highlighted |
| AI "invents" data | Prompt forbids it; parser strips placeholders ("N/A", "unknown", "-"); empty strings stay empty |
| Two recruiters import the same driver at once | DB unique index + `ON CONFLICT`; second writer gets "already in base" |
| Prompt injection via screenshot text | Model output is data only, validated by Zod, rendered as text; model has no tools |
| PII in screenshots | Private bucket, signed URLs (5 min), auto-delete after 15 days |
| Supabase/Vercel unreachable from the build sandbox | Development and tests run against local Supabase in Docker; you run migrations on the hosted project from the README |
| Scope creep in brand work | Brand is time-boxed inside Phase 1 |

---

## 9. Open questions (small)

1. **Load type values.** "Amazon only" (a customer) and "Power only" (an equipment set-up) can overlap — an Amazon load is often power only. Keep the three values as one choice, or split into two fields (Customer: Amazon/Mixed · Trailer: Power only/Own trailer)? *Default: one field, your three values.*
2. **Re-applied event.** OK to add a `re_applied` line to the driver's timeline (no other change)? *Default: yes.*
3. **Timezone.** Is Central (Chicago) right for the office? *Default: yes.*
4. **Extraction model.** Opus 5.5 (most accurate, ≈ $0.04/image) or Haiku 5.5 (≈ $0.001/image)? *Default: Opus 5.5, switchable by env var; I'll compare both on your real screenshots in Phase 2 and show you the numbers.*
