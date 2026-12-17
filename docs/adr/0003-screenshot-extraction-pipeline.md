# ADR-0003: Screenshot extraction pipeline
**Status:** Accepted   **Date:** 2026-12-17   **Deciders:** Iskandar

## Context
Recruiters drop 1–10 screenshots at a time, 50–100 per day in total. Target: screenshot → reviewed drivers in under 30 seconds. The same pipeline must later run from a Telegram bot. Screenshots contain personal data and are deleted after 15 days. Vercel Functions accept at most 4.5 MB per request body; images can be up to 10 MB.

## Decision
1. **Upload:** browser validates type (PNG/JPEG/WebP; HEIC → JPEG) and size (≤ 10 MB), then **downscales to max 1,600 px on the long edge and re-encodes as JPEG ~0.85** (≈ 200–400 KB; keeps text sharp, fits the free storage tier and lowers image tokens), asks a Server Action for a **signed upload URL**, uploads straight to the private `screenshots` bucket at `<workspace>/<batch>/<uuid>.<ext>` (server-generated path; no user-supplied names), then marks the `import_item` as `uploaded`. The server re-checks magic bytes and size before use.
2. **Extract (one call per image):** the browser calls `extractImportItem(itemId)` for each image, at most 3 in parallel. The Server Action loads the image from Storage (never from a user URL), sends it to Claude with a fixed system prompt and **structured output** (JSON schema `{drivers:[{name, phone, email, experience, location, equipment, load_type, driver_type, notes}]}`), effort `low`, adaptive thinking (default).
3. **Validate:** Zod parse; strip placeholder values ("N/A", "-", "unknown"); on failure retry once with the error appended; then mark the item `failed` with a readable message.
4. **Normalize & match:** E.164 phone (US default), lowercase email, then ADR-0004 matching. Results are saved in `import_items.extracted` so the review page survives a reload.
5. **Progress:** item states `uploaded → reading → ready | failed`, shown with the pipeline pills ("Reading 2 of 5…"). Realtime on `import_items` updates the page.
6. **Model:** `EXTRACTION_MODEL` env var, default **`claude-haiku-5-5`** (free-first setup chosen by Iskandar; ≈ $2/month). The system prompt is cached. Server-side refusal fallback is enabled.
7. **Rate limit:** 60 images per user per 10 minutes, 600 per workspace per day, counted in `ai_usage` in Postgres.
8. **Retention:** daily Vercel cron deletes objects older than 15 days and sets `image_deleted_at`.
9. **Seam:** `lib/extraction/extractDrivers(imageBytes, mime, ctx)` takes no request objects, so the Telegram bot can call it.

## Options Considered

### Option A: Synchronous per-image calls driven by the browser (chosen)
| Complexity | Cost | Scalability | Team familiarity |
|---|---|---|---|
| Low | No extra infra | Fine to thousands of images/day | High |

**Pros:** No queue; each image is its own short function call (10–25 s), well inside Vercel limits; parallel images keep the batch under 30 s; failures are per image and retryable from the UI.
**Cons:** If the user closes the tab mid-batch, unfinished images stay `uploaded` until they reopen the batch (it resumes automatically).

### Option B: Background job queue (e.g. Supabase Queues / pgmq + worker, or Inngest)
| Complexity | Cost | Scalability | Team familiarity |
|---|---|---|---|
| Medium–High | Extra service or always-on worker | Very high | Low |

**Pros:** Survives closed tabs; smooth for bursts of hundreds.
**Cons:** More moving parts, harder local testing; not needed at 100 images/day.

### Option C: One request for the whole batch
| Complexity | Cost | Scalability | Team familiarity |
|---|---|---|---|
| Lowest | None | Poor | High |

**Pros:** Simplest code.
**Cons:** A 10-image batch can exceed function time limits; one bad image fails all.

### Model choice (sub-decision)
| Model | ≈ $/image | ≈ $/month at 100/day | Notes |
|---|---|---|---|
| Claude Opus 5.5 | 0.04 | 90 | Most accurate on messy, low-res screenshots |
| Claude Sonnet 5.5 | 0.02 | 45 | Middle |
| Claude Haiku 5.5 | 0.001 | 2 | Cheapest; accuracy to be measured |

## Trade-off Analysis
At our volume a queue adds operational weight for no user-visible gain; A meets the 30-second target with no new infrastructure, and the item-state table gives resumability. For the model, Iskandar chose the cheapest option to start (Haiku 5.5). A wrong phone digit costs a recruiter real time, so the review screen stays mandatory, and the Phase 2 comparison on real screenshots will show whether a stronger model is worth ~$45–90/month.

## Consequences
- Easier: debugging (one image = one log line with tokens and cost), retries, the Telegram seam.
- Harder: very large batches depend on the tab staying open (mitigated by resume).
- Revisit: if volume grows past ~2,000 images/day or the Telegram bot needs bursts, move step 2 to Supabase Queues.

## Action Items
1. Build `lib/extraction` with unit tests for the parser.
2. In Phase 2, run all three models on 20 of your real anonymized screenshots; report field accuracy and cost; Iskandar picks the default.
3. Add `ANTHROPIC_API_KEY`, `EXTRACTION_MODEL` to Vercel.
