# Research notes

**Date:** 2026-12-17. Sources are listed per section. Each finding says what it changes in the plan.

## 1. Replacing "Endorsements" with a field that fits our drivers

FMCSA endorsements (H, N, T, X…) describe cargo licensing. Our recruiters ask a different question: **which kind of loads the driver wants to run.**

- **Power only** means the driver brings a tractor and a CDL but **no trailer**, and pulls a trailer owned by the shipper or broker. Amazon Relay's own guide describes power-only loads that run on Amazon-provided trailers, so carriers without a trailer can still haul. ([Amazon Relay: power only loads](https://relay.amazon.com/blog/load-types-programs/power-only-loads-on-amazon-relay), [How owner-operators thrive with Amazon Relay](https://relay.amazon.com/blog/intro-to-amazon-relay/how-owner-operators-thrive-with-amazon-relay))
- **"Amazon only"** owner-operator jobs are their own recruiting category (job boards list "Amazon Relay Owner Operator" and "Owner Operator Amazon Power Only" separately). ([ZipRecruiter: Amazon Relay Owner Operator](https://www.ziprecruiter.com/Jobs/Amazon-Relay-Owner-Operator), [ZipRecruiter: Owner Operator Amazon Power Only](https://www.ziprecruiter.com/Jobs/Owner-Operator-Amazon-Power-Only))
- Carrier applications usually separate *equipment experience* from *haul/load preference* (e.g. TransAm's "Preferred Haul Type"). There is no industry-standard name. ([TransAm application](https://hiringdriversnow.com/?p=158283), [Schneider: types of trucking](https://schneiderjobs.com/blog/types-of-trucking))

**Recommendation:** call the field **"Load type"**. Recruiters already say "what loads do you run?", and the word is short enough for a table column and a mobile card. Values: **Amazon only · Power only · Mixed** (+ blank when unknown). Alternatives considered: "Freight type" (sounds like dry van/reefer, which is a different thing), "Haul type" (fine, less common in chat), "Lane" (means geography).

Note: "Power up only" in your message is read as **Power only**, the standard industry term.

## 2. Google Sheets access without a scary consent screen

- `drive.file` is Google's **recommended, non-sensitive** scope. It only covers files the app creates or files the user picks in the **Google Picker**. ([Choose Drive API scopes](https://developers.google.com/workspace/drive/api/guides/api-specific-auth), [Choose Sheets API scopes](https://developers.google.com/workspace/sheets/api/scopes))
- `spreadsheets.readonly` is **sensitive** and triggers Google's app verification, plus an "unverified app" warning until approved. ([Requesting minimum scopes](https://support.google.com/cloud/answer/13807380))
- This works the same for personal Gmail and company Google Workspace accounts.

**Effect:** Picker + `drive.file` only (ADR-0005). The recruiter picks the old sheets; the app can read those and the sheets it exports, nothing else.

## 3. Supabase: RLS speed and plan

- Wrap `auth.uid()` as `(select auth.uid())` in policies so Postgres evaluates it once per query, not once per row. Supabase measured large gains. Put membership checks in a `security definer` function in a non-exposed schema with a fixed `search_path`, and index every column policies use. ([RLS performance and best practices](https://supabase.com/docs/guides/troubleshooting/rls-performance-and-best-practices-Z5Jjwv), [RLS performance guide](https://supabase.com/docs/guides/database/postgres/row-level-security-performance))
- **Free projects pause** after about a week of low activity; paid projects never pause. Pro is $25/month with daily backups (7-day retention). ([Project pausing](https://supabase.com/docs/guides/platform/free-project-pausing), [Pricing](https://supabase.com/pricing))
- Storage has no built-in "delete after N days" rule in the material I found, so a scheduled job removes screenshots after 15 days.

**Effect:** ADR-0001 recommends Pro; ADR-0002 uses `(select auth.uid())` + `private.is_member()`.

## 4. Vercel limits that shape the design

- Hobby cron jobs run **once per day** at most, with ±59 min precision. That's enough for a daily screenshot purge. Vercel is moving cron jobs to a newer "Schedules" product. ([Cron usage and pricing](https://vercel.com/docs/schedules/cron-jobs/usage-and-pricing), [100 cron jobs per project](https://vercel.com/changelog/cron-jobs-now-support-100-per-project-on-every-plan))
- Vercel Functions accept request bodies up to **4.5 MB**, and screenshots can be up to 10 MB. Images therefore upload **straight from the browser to Supabase Storage** with a signed upload URL, and the server only receives the item id. ([Vercel limits](https://vercel.com/docs/limits))
- The Hobby plan is for personal, non-commercial use, so a company tool should run on Pro. ([Hobby plan](https://vercel.com/docs/plans/hobby))

## 5. Claude vision for extraction

Prices from Anthropic's current model table (per million tokens):

| Model | Input | Output |
|---|---|---|
| Claude Opus 5.5 (`claude-opus-5-5`) | $4.00 | $20.00 |
| Claude Sonnet 5.5 (`claude-sonnet-5-5`) | $2.00 | $10.00 |
| Claude Haiku 5.5 (`claude-haiku-5-5`) | $0.10 | $0.50 |

Estimate for one phone screenshot: ~1.6k image tokens + ~0.8k prompt tokens in, ~1–1.5k tokens out (JSON for ~10 drivers plus a little reasoning at `low` effort).

| Model | ≈ per image | 100 images/day × 22 work days |
|---|---|---|
| Opus 5.5 | ~$0.04 | ~$90/month |
| Sonnet 5.5 | ~$0.02 | ~$45/month |
| Haiku 5.5 | ~$0.001 | ~$2/month |

Structured outputs (`output_config.format` with a JSON schema) constrain the reply to our shape, and Zod validates it again on our side. The prompt is the same for every image, so it is cached. The model is an env var (`EXTRACTION_MODEL`), so switching is a config change. The final choice should come from a small accuracy test on your real screenshots (ADR-0003).

## 6. Versions current today (npm registry, 2026-12-17)

`next 16.5`, `react 19.3`, `@supabase/ssr 0.12`, `@supabase/supabase-js 2.120`, `tailwindcss 4.3`, `zod 4.6`, `libphonenumber-js 1.13`, `@tanstack/react-table 9.3`, `@tanstack/react-virtual 3.15`, `vitest 5.1`, `@playwright/test 1.66`, `@anthropic-ai/sdk 1.22`, `supabase` CLI `3.7`.
