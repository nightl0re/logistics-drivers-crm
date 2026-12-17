# ADR-0002: Multi-tenancy & security model
**Status:** Accepted   **Date:** 2026-12-17   **Deciders:** Iskandar

## Context
The original brief had each carrier (Isola, 2131, AKM) as a separate tenant. After discussion: Isola is gone, and the recruiting team works for **all** carriers from one pool. A driver enters without a carrier and is later assigned to 2131 Transportation, AKM or C&D Small. Every recruiter sees every driver. Requirements still include "enforce access in the database, not just the UI", and roles `owner/admin/recruiter` where recruiters cannot change roles.

## Decision
- **Tenant = workspace.** Every business table has `workspace_id`. Today there is one workspace; RLS still enforces membership on every table.
- **Carriers are data, not tenants**: a `carriers` table and a nullable `drivers.carrier_id`.
- **Policies** use `private.is_member(workspace_id)` and `private.has_role(workspace_id, roles[])`, both `security definer`, `stable`, `set search_path = ''`, in a schema not exposed through the API, with `(select auth.uid())` inside.
- **Writes** go through Server Actions that call `requireMember(role)` first; RLS is the second wall. The service-role key is used only by the cron job and the invite acceptance step, never in a request on behalf of a user's data.
- Recruiters: read/write drivers, activities (insert only), imports, own saved views. Admins: plus invitations, statuses, carriers, members (not owners). Owners: everything incl. roles.
- `activities` has no UPDATE/DELETE policy at all (history is append-only).
- Storage bucket `screenshots` is private; object paths start with `<workspace_id>/` and storage policies check membership on that prefix.

## Options Considered

### Option A: Single workspace with `workspace_id` + RLS (chosen)
| Complexity | Cost | Scalability | Team familiarity |
|---|---|---|---|
| Low–Medium | None | Ready for more workspaces later | Medium |

**Pros:** Matches how the team works now; isolation is real and tested; adding a second company later is an insert, not a migration.
**Cons:** One extra column and index prefix everywhere.

### Option B: Carrier as tenant (original brief)
| Complexity | Cost | Scalability | Team familiarity |
|---|---|---|---|
| Medium | None | Good | Medium |

**Pros:** Strong separation between carriers.
**Cons:** Contradicts the workflow: a driver must exist before a carrier is chosen, and recruiters work across carriers; would force the same driver into three rows.

### Option C: No tenancy column, app-level checks only
| Complexity | Cost | Scalability | Team familiarity |
|---|---|---|---|
| Lowest | None | Poor (rewrite to add tenants) | High |

**Pros:** Simplest queries.
**Cons:** Fails the "enforce in the database" requirement; any bug in a server action leaks data.

## Trade-off Analysis
A keeps DB-level enforcement and matches the real workflow at the cost of a column. B models the wrong thing. C is unsafe.

## Consequences
- Easier: one dedup scope (whole team); dashboards can group by carrier.
- Harder: every query and index carries `workspace_id`; tests must create a second workspace to prove isolation.
- Revisit: if a carrier ever needs its own login with restricted visibility, add a `carrier_viewer` role with a policy on `carrier_id`.

## Action Items
1. Migration `0001_core.sql` with tables, enums, helper functions and policies.
2. pgTAP tests: outsider can't read/insert/update; recruiter can't change roles; activities immutable.
3. `lib/auth/require.ts` used by every Server Action, with a lint check in review.
