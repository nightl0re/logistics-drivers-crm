# ADR-0004: Deduplication strategy
**Status:** Accepted   **Date:** 2026-12-17   **Deciders:** Iskandar

## Context
"Same phone = same driver" across the whole team. Drivers re-apply through different lead forms, sometimes with a different email or a differently formatted phone. When a driver who is already in the base applies again, **nothing on the driver changes**: the recruiter sees who has the driver and can open the history. Two recruiters may import the same driver at the same moment.

## Decision
- **Phone key:** `libphonenumber-js`, default country US. Accept only valid NANP numbers (`+1` + 10 digits) as `phone_e164`. Invalid or non-US numbers: `phone_e164 = null`, kept in `phone_raw`, flagged on the review screen.
- **Email key:** trimmed, `lower(email)`, basic syntax check.
- **DB constraints:** `unique (workspace_id, phone_e164) where phone_e164 is not null` and `unique (workspace_id, lower(email)) where email is not null`. They include soft-deleted rows.
- **Matching order** for each extracted row:
  1. phone matches driver X → duplicate of X;
  2. else email matches driver Y → duplicate of Y;
  3. phone → X and email → Y with X ≠ Y → **conflict**, shown to the user, unchecked;
  4. the same phone twice inside one batch → merged into one review row.
- **Duplicates on the review screen:** unchecked; label "Already applied · <status> · <recruiter> · <carrier>" and "View history". If the user saves anyway, the driver record is **not modified**; one `re_applied` activity is written with source, batch and the extracted notes in its payload.
- **Soft-deleted match:** the driver is restored (deleted_at cleared), an activity records it.
- **Race safety:** inserts use `insert … on conflict do nothing returning id`; if nothing returns, the row is re-read and treated as a duplicate. No JS-side "check then insert".

## Options Considered

### Option A: Phone-first, email fallback, DB-enforced, no field overwrite (chosen)
| Complexity | Cost | Scalability | Team familiarity |
|---|---|---|---|
| Low | None | Index lookups, O(1) per row | High |

**Pros:** Simple rule recruiters can predict; impossible to create duplicates even under races; history is preserved.
**Cons:** A driver with two different phones and no email becomes two records (fixable later with a manual merge tool).

### Option B: Fuzzy matching (name + location similarity)
| Complexity | Cost | Scalability | Team familiarity |
|---|---|---|---|
| High | None | Slower | Low |

**Pros:** Catches more duplicates.
**Cons:** False positives merge different people with common names; can't be a DB constraint.

### Option C: Auto-merge new data into the existing record
| Complexity | Cost | Scalability | Team familiarity |
|---|---|---|---|
| Medium | None | Fine | Medium |

**Pros:** Keeps the record "freshest".
**Cons:** Iskandar asked that nothing changes; silent overwrites hide what the original recruiter knew.

## Trade-off Analysis
Exact keys enforced by Postgres are the only approach that meets "zero duplicates" under concurrency. Keeping the record unchanged and logging `re_applied` respects ownership while still recording the event.

## Consequences
- Easier: reliable counts on the dashboard; simple mental model.
- Harder: international numbers need manual entry.
- Revisit: add a manual "Merge two drivers" admin action if two-phone duplicates show up.

## Action Items
1. `lib/phone/normalize.ts` + exhaustive unit tests.
2. `lib/dedup/match.ts` with a single SQL lookup per batch (`where phone_e164 = any($1) or lower(email) = any($2)`), not one query per row.
3. Concurrency e2e test: two parallel saves of the same driver produce one row.
