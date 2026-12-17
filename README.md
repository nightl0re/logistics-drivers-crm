# Driver CRM

One shared pipeline for truck-driver recruiting. Recruiters drop screenshots of new leads; the app reads them, catches drivers already in the base, and the whole team works from one live list.

- **Plan & decisions:** [`docs/PLAN.md`](docs/PLAN.md) · [`docs/adr/`](docs/adr) · [`docs/BRAND.md`](docs/BRAND.md) · [`docs/RESEARCH.md`](docs/RESEARCH.md)
- **Stack:** Next.js 16 (App Router, Server Actions, Cache Components) · Supabase (Postgres + RLS, Auth, Storage, Realtime) · Tailwind 4 · Zod · Vitest · Playwright · pgTAP

## Status

| Phase | |
|---|---|
| 0 · Setup | ✅ |
| 1 · Foundation + brand | ✅ auth, team, statuses, companies, drivers list, `/brand` |
| 2 · Screenshot import | next |
| 3 · Drivers workspace | — |
| 4 · Dashboard · 4b · Google Sheets | — |

---

## Run it locally

Needs **Node 22+** and **Docker** (for the local Supabase stack).

```bash
npm install
```

```bash
npx supabase start
```

`supabase start` prints the local URL and keys. Put them in `.env.local`:

```bash
cp .env.example .env.local
```

Fill in `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_SECRET_KEY` from `npx supabase status`. Then reset the database (migrations + fake seed data) and start the app:

```bash
npx supabase db reset
```

```bash
npm run dev
```

Open http://localhost:3000 and sign in with a seeded **local-only** account (password `Password123`):

| Email | Role |
|---|---|
| owner@example.test | Owner |
| rita@example.test | Recruiter |
| sam@example.test | Recruiter |

The 40 seeded drivers are fictional (phones in the reserved 555-01xx range, `.test` emails).

### Tests

```bash
npm run check
```

`check` runs lint, typecheck and unit tests. Database security (RLS) tests need the local stack running:

```bash
npm run test:db
```

End-to-end tests build the app and drive a real browser:

```bash
npx playwright install chromium
```

```bash
npm run test:e2e
```

CI (`.github/workflows/ci.yml`) runs all of the above on every push.

---

## Deploy (free tier)

Everything below fits the free plans of Supabase and Vercel. When to upgrade is in [ADR-0001](docs/adr/0001-backend-and-hosting.md).

### 1. Supabase project

1. Create a project at [supabase.com/dashboard](https://supabase.com/dashboard): region **East US**, plan **Free**. Save the database password.
2. **Authentication → Sign In / Providers:** keep **Email** on, turn **"Allow new users to sign up" off**. Accounts are only created through invite links.
3. **Authentication → URL Configuration:** set **Site URL** to your Vercel URL (for example `https://driver-crm.vercel.app`).
4. Push the database schema from your computer:

```bash
npx supabase login
```

```bash
npx supabase link --project-ref YOUR_PROJECT_REF
```

```bash
npx supabase db push
```

`YOUR_PROJECT_REF` is the `xxxx` part of `https://xxxx.supabase.co`. `db push` applies `supabase/migrations/`; it never loads the fake seed data.

5. Create the workspace and your owner account (you'll be asked for a password):

```bash
SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co SUPABASE_SECRET_KEY=sb_secret_... node scripts/bootstrap.mjs --workspace "Recruiting team" --email you@yourcompany.com --name "Your Name"
```

### 2. Vercel project

1. [vercel.com/new](https://vercel.com/new) → import `nightl0re/logistics-drivers-crm`. Framework: Next.js (detected).
2. Add the environment variables below, then deploy.
3. Sign in with the owner account, open **Settings → Team**, and create invite links for your recruiters.

### Environment variables

| Variable | Where to get it | Secret? |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → Data API → Project URL | no |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase → Project Settings → API Keys → Publishable key (`sb_publishable_…`) | no |
| `SUPABASE_SECRET_KEY` | Supabase → Project Settings → API Keys → Secret key (`sb_secret_…`). Server only. | **yes** |
| `NEXT_PUBLIC_SITE_URL` | Your Vercel URL, used in invite links | no |
| `ANTHROPIC_API_KEY` | [console.anthropic.com](https://console.anthropic.com) → API Keys (Phase 2) | **yes** |
| `EXTRACTION_MODEL` | `claude-haiku-5-5` (default) | no |
| `CRON_SECRET` | Any long random string (Phase 2) | **yes** |
| `NEXT_PUBLIC_GOOGLE_*` | Google Cloud console (Phase 4b) | no |

Never commit `.env.local`. It is git-ignored.

---

## How people get in

- **No public sign-up.** An owner or admin opens **Settings → Team → Invite**, which creates a one-time link (valid 7 days). Send it by text, Telegram or WhatsApp. The person sets their name and password, and they're in.
- **Forgot password:** an admin clicks **Reset link** next to the person and sends them that link (valid 1 hour). No email provider is needed.
- **Roles:** *Owner* (everything, incl. other owners) · *Admin* (team, statuses, companies; can't touch owners) · *Recruiter* (drivers and imports). These rules are enforced in the database by Row Level Security, not only in the UI.

## Project layout

```
app/                 routes: (auth) sign-in & invites, (app) the signed-in app, brand/
components/          ui/ primitives restyled to the design system, feature components
lib/                 auth, supabase clients, server actions, dates, search
styles/tokens.css    every color, radius and motion token (no hex values in components)
supabase/            migrations, seed (local only), pgTAP tests
scripts/             bootstrap (first owner), build-logo (regenerates logo SVGs)
docs/                plan, ADRs, brand, research, code reviews
```
