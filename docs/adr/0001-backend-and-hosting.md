# ADR-0001: Backend & hosting
**Status:** Proposed   **Date:** 2026-12-17   **Deciders:** Iskandar

## Context
The team needs one shared, global database that every recruiter uses live, from office laptops and phones. We need Postgres-grade constraints (unique phone per workspace), row-level security enforced in the database, file storage for screenshots, auth with email + password, and live updates. The team has no dedicated ops person, and Iskandar has shipped on Vercel before. Load: a handful of recruiters, 50–100 screenshots per day, tens of thousands of drivers over time.

## Decision
**Supabase (Pro plan) for Postgres, Auth, Storage and Realtime; Vercel (Pro plan) for the Next.js app.** One Supabase project in a US region close to the Vercel functions (us-east-1 / iad1).

## Options Considered

### Option A: Supabase + Vercel
| Complexity | Cost | Scalability | Team familiarity |
|---|---|---|---|
| Low | ~$45/mo (Supabase Pro $25 + Vercel Pro $20) | Good to millions of rows; vertical compute upgrades | High (Vercel used before; Postgres is standard) |

**Pros:** Real Postgres (unique indexes, `pg_trgm`, SQL tests); RLS is native; Auth, Storage and Realtime all respect the same policies; migrations are plain SQL in git; a local copy runs in Docker for tests.
**Cons:** Two vendors; Free tier pauses idle projects, so Pro is required; Realtime `postgres_changes` gets expensive at high fan-out (not an issue at our size).

### Option B: Firebase (Firestore + Firebase Auth + Storage) + Vercel or Firebase Hosting
| Complexity | Cost | Scalability | Team familiarity |
|---|---|---|---|
| Medium | Pay per read/write; a 50k-row grid with filters gets expensive | Very high | Low |

**Pros:** Excellent realtime and offline; generous free tier.
**Cons:** No relational constraints, so "same phone = same driver" needs a transaction-per-insert workaround with a lookup document; no SQL for dashboards; full-text and trigram search need an external service; security rules are a separate language and harder to test.

### Option C: Self-hosted Postgres (e.g. a VPS or managed RDS) + own auth + S3 + Vercel
| Complexity | Cost | Scalability | Team familiarity |
|---|---|---|---|
| High | $20–60/mo infra + significant engineering time | High | Low |

**Pros:** Full control, no vendor lock-in.
**Cons:** We would build auth, password reset, invites, file signing and realtime ourselves; backups, upgrades and security patches become our job; slowest path to v1.

## Trade-off Analysis
The hardest requirements (DB-enforced tenant isolation, DB-enforced dedup, fast search) all point to Postgres. Between A and C, A gives the same Postgres plus auth, storage and realtime for $25/month and no ops. Firebase fits the realtime part best but fails dedup, search and dashboards, which are core to the product.

## Consequences
- Easier: one SQL schema governs data, auth checks, file access and realtime; local dev mirrors production.
- Harder: Supabase-specific pieces (`auth.uid()`, storage policies) tie us to Supabase; leaving would mean replacing auth and storage, though the data is plain Postgres.
- Revisit: if Realtime fan-out or connection limits become a problem, move list updates to Realtime Broadcast from DB triggers.

## Action Items
1. Iskandar creates a Supabase project (Pro, US East) and a Vercel project (Pro) linked to `nightl0re/logistics-drivers-crm`.
2. Configure custom SMTP (e.g. Resend) in Supabase Auth for invite and reset emails.
3. Turn off public sign-ups in Supabase Auth.
4. Add the env vars from `.env.example` to Vercel.
