# ADR-0006: Search & pagination at scale
**Status:** Accepted   **Date:** 2026-12-17   **Deciders:** Iskandar

## Context
The drivers list must respond in under 300 ms (server) at 50,000 drivers. Recruiters search by partial name, last digits of a phone, part of an email, or a word from notes, often with typos, combined with filters (status, recruiter, carrier, follow-up due/overdue, source).

## Decision
- **Postgres `pg_trgm`.** A stored generated column `search_text` = lowercased name + phone digits + email + location + notes; one GIN `gin_trgm_ops` index. Queries use `search_text ilike '%' || $q || '%'` (trigram-accelerated for 3+ chars); 1–2 char queries search only name prefix and phone suffix.
- **Phone search** strips non-digits from the query so "(312) 555" and "312555" both match.
- **Keyset (cursor) pagination**, 50 rows per page, ordered by `(sort_column, id)`; the cursor is an opaque base64 of the last row's values. No `OFFSET`. Total count is an estimate unless filters are narrow (exact `count(*)` capped at 10,000, shown as "10,000+").
- **Composite btree indexes** prefixed by `workspace_id` for every filter and sort column.
- **Client:** TanStack Table in manual mode (server does sort/filter), virtualized rows, debounced search (250 ms).
- **Realtime:** subscribe to changes on `drivers` for the workspace; patch rows in the loaded page in place instead of refetching.

## Options Considered

### Option A: Postgres trigram + keyset (chosen)
| Complexity | Cost | Scalability | Team familiarity |
|---|---|---|---|
| Low | None | Comfortable to ~1M rows per workspace | High |

**Pros:** One system; RLS applies to search automatically; typo-tolerant substring search fits names and phones.
**Cons:** No relevance ranking beyond similarity; large notes make the index bigger.

### Option B: Postgres full-text search (`tsvector`)
| Complexity | Cost | Scalability | Team familiarity |
|---|---|---|---|
| Low | None | High | Medium |

**Pros:** Great for long notes and word stemming.
**Cons:** Poor at partial phone numbers and partial names ("Kos" → "Kosimov"); would still need trigram for those.

### Option C: External search (Typesense / Meilisearch / Algolia)
| Complexity | Cost | Scalability | Team familiarity |
|---|---|---|---|
| High | $0–$100+/mo | Very high | Low |

**Pros:** Instant search, ranking, facets.
**Cons:** Second copy of PII to secure and sync; tenant isolation re-implemented outside RLS; overkill at 50k rows.

## Trade-off Analysis
At our scale trigram search in Postgres is fast enough and keeps security in one place. Full-text can be added for notes later without changing the API.

## Consequences
- Easier: one query path, testable with SQL; no sync jobs.
- Harder: we must benchmark with a 50k seed and watch `EXPLAIN ANALYZE` in review.
- Revisit: above ~1M drivers or if ranked search is needed, consider an external engine.

## Action Items
1. Migration with `create extension pg_trgm`, `search_text` and indexes.
2. `scripts/seed-50k.ts` and a benchmark script that reports p95 server time for 10 typical queries; result recorded in `docs/reviews/phase-3.md`.
