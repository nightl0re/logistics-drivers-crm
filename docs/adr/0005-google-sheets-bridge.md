# ADR-0005: Google Sheets import/export approach
**Status:** Proposed   **Date:** 2026-12-17   **Deciders:** Iskandar

## Context
Existing driver lists live in many Google Sheets owned by personal Gmail and company Google accounts. We need a one-time migration into the base (with dedup) and an ongoing "Export to Google Sheets" of the current view. Phones in Sheets often arrive as numbers or in scientific notation (`1.2345678901E+10`). Broad Google scopes trigger Google's app verification and an "unverified app" warning.

## Decision
- **Scope:** only `https://www.googleapis.com/auth/drive.file` (non-sensitive). Users choose sheets in the **Google Picker**, which grants access to those files only. Sheets the app creates are also covered.
- **Tokens:** Google Identity Services *token model* in the browser gives a short-lived access token (≈1 h). It is passed to a Server Action for the one operation and **never stored**. No refresh tokens in our database.
- **Import:** read with `valueRenderOption=FORMATTED_VALUE` so cells arrive as text as shown in the sheet; additionally detect numeric/scientific strings in phone columns and rebuild the 10/11-digit number before E.164. Mapping UI (header → field) with auto-guess, preview of the first 20 rows, then the same dedup as screenshots, recorded as an `import_batch` of kind `sheet`.
- **Export:** create a new spreadsheet, or update the one stored in `sheet_exports` for that saved view (clear + write, same link). Write with `valueInputOption=RAW` so phones and dates aren't re-parsed. Rows are capped at 50,000 per export.
- **CSV download** for everyone, no Google needed, generated server-side as a streamed response with formula-injection protection (cells starting with `= + - @` are prefixed with `'`).

## Options Considered

### Option A: Picker + `drive.file`, no stored tokens (chosen)
| Complexity | Cost | Scalability | Team familiarity |
|---|---|---|---|
| Medium | Free | Fine | Medium |

**Pros:** No Google verification; works for personal and Workspace accounts; least access; no secrets to leak.
**Cons:** User must pick files (that's also the safest UX); scheduled background exports are impossible without the user present.

### Option B: `spreadsheets.readonly` + `drive.file`, stored refresh tokens
| Complexity | Cost | Scalability | Team familiarity |
|---|---|---|---|
| Medium–High | Free, but weeks of verification | Fine | Low |

**Pros:** Could list all sheets automatically; background sync.
**Cons:** Sensitive scope → verification and warning screen; storing refresh tokens is a liability.

### Option C: CSV only (users download sheets and upload CSV)
| Complexity | Cost | Scalability | Team familiarity |
|---|---|---|---|
| Low | Free | Fine | High |

**Pros:** No Google integration at all.
**Cons:** Extra manual steps for every old sheet; export doesn't keep a live link.

## Trade-off Analysis
The migration is one-time and user-driven, so the Picker's "choose files" step costs nothing and removes the verification and token-storage problems. Ongoing two-way sync is not required.

## Consequences
- Easier: security review; onboarding (no scary consent screen).
- Harder: in-place export update needs the user to click "Connect Google" once per session.
- Revisit: if an automatic nightly export is wanted, reconsider stored tokens with encryption.

## Action Items
1. Iskandar creates a Google Cloud project, enables Drive API, Sheets API and Picker API, creates an OAuth client (web) and a browser API key restricted to our domain.
2. Unit tests for cell → text normalization (numbers, `E+`, leading `'`, spaces, dashes).
