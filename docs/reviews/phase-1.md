## Code Review: Phase 1

Scope: Phase 0–1, covering the scaffold, design tokens, brand (`/brand`, logo set), database schema and RLS, password auth with invite and reset links, the app shell, the drivers list (read-only) and Settings (team, statuses, companies).

### Summary

The foundation is in good shape. Workspace isolation is enforced in Postgres: every table has RLS, and cross-workspace references are blocked by composite foreign keys. 32 pgTAP tests cover this. Every server action checks the role on the server, and the database checks it again. No secret reaches the browser: the service-role client and the server env sit behind `server-only`.

The review found one Critical issue. Changing the default status took two separate writes, which could leave the workspace with no default status. It is fixed, along with two High issues. The suggestions below are not blocking.

### Critical Issues

| # | File | Line | Issue | Severity |
|---|------|------|-------|----------|
| 1 | `lib/settings/actions.ts` | `setDefaultStatus` | Clearing the old default and setting the new one were two separate writes. If the second failed, or the id belonged to another workspace (RLS matched 0 rows without an error), the workspace was left with **no default status**, so imports in Phase 2 would have nothing to start drivers in. **Fixed:** this now goes through the atomic `public.set_default_status` RPC (security invoker, so RLS still applies), which raises an error when nothing was updated. Covered by 3 new pgTAP tests. | Critical (fixed) |
| 2 | `lib/settings/actions.ts` | `moveStatus` | Swapping two positions was two unchecked writes, so a half-done swap could leave two statuses at the same position. **Fixed:** now uses the atomic `public.swap_status_positions` RPC, and the action checks its error. Covered by a pgTAP test. | High (fixed) |
| 3 | `app/(auth)/accept-invite/[token]/page.tsx` | 14 | The invite page read the clock (`new Date()`) without first marking the request as dynamic, which Next.js 16 reports as an error during prerendering. **Fixed:** the page now calls `await connection()` before checking expiry. The e2e run's server log is now clean. | High (fixed) |

### Suggestions

| # | File | Line | Suggestion | Category |
|---|------|------|------------|----------|
| 1 | `lib/auth/actions.ts` | `signIn` | Sign-in brute force is limited only by Supabase Auth's built-in rate limits. Phase 2 adds a database-backed rate limiter for the AI endpoint, and sign-in should reuse it (per IP and per email). | Security |
| 2 | `lib/drivers/queries.ts` | `listDrivers` | The list shows the first 50 rows only. Keyset pagination ("Load more") arrives with the Phase 3 grid (ADR-0006). The query is bounded, so this is not a correctness issue. | Performance |
| 3 | `supabase/migrations/…_core.sql` | `drivers_log_activity` | `field_updated` stores only the field names, not old and new values. That is enough for the timeline now; consider storing a value diff if the team wants to see "phone changed from X to Y". | Maintainability |
| 4 | `app/(app)/settings/*` | — | Settings changes refresh the page with `revalidatePath`. If two admins edit statuses at the same time, the last write wins. This is acceptable for a team of this size. | Correctness |
| 5 | `scripts/bootstrap.mjs` | — | The script is not covered by automated tests, because it needs a hosted project. It refuses to run when a workspace already exists, so re-running is safe. Test it by hand once on the real project. | Test coverage |

### What Looks Good

- **Security**
  - Every table has RLS.
  - Helper functions sit in a non-exposed `private` schema with `search_path = ''`.
  - `anon` has no grants.
  - Activities are append-only, and users can't forge another person's activity.
  - Only admins can soft-delete.
  - The last owner can't leave or be demoted.
  - Invite tokens are 256-bit random values, stored only as SHA-256, single-use (claimed atomically) and expire after 7 days.
  - Sign-up is turned off, so the only way in is an invite.
  - Login errors are generic, so they don't reveal which emails exist.
  - `next` redirect paths are checked, so there is no open redirect.
  - Nothing uses `dangerouslySetInnerHTML`.
  - Server Actions get Next.js's built-in origin check, which covers CSRF.
- **Correctness**
  - Phone and email uniqueness are DB unique indexes, which include soft-deleted rows, so the race between two recruiters is settled by Postgres.
  - Follow-up dates are compared against "today" in the workspace's timezone, not the server's.
- **Performance**
  - RLS predicates use the `(select private.my_workspace_ids())` pattern, so each is evaluated once per query.
  - Every foreign key and filter column is indexed.
  - A trigram GIN index backs search.
  - The drivers query embeds its relations in one round trip, so there is no N+1.
- **Maintainability**
  - Colors, radii and motion come only from `styles/tokens.css`.
  - A unit test checks WCAG AA contrast for every pill and core text pair.
  - The logo SVGs and React component are generated from one spec.
- **Tests**
  - 44 unit tests, 32 database tests and 4 end-to-end flows. The e2e flows cover redirect to login, the wrong-password message, the full invite flow (with permission and single-use checks), and phone search.

### Verdict

**Approve.** Both blocking issues are fixed and covered by tests.
