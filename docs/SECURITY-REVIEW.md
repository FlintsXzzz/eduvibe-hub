# Security Review: generated Supabase types vs. migrations

Status: **open** · Scope: `src/integrations/supabase/types.ts` vs. `supabase/migrations/` (11 migrations)
Last verified against the repo: 2026-12-15.

> **2026-12-15 update:** remediation for the economy/privilege findings (E-1..E-5)
> and the remote-only debug objects is in
> `supabase/migrations/20261215093000_b7e4c2d1-9a3f-4c5e-8d6b-1f2a3c4d5e6f.sql`
> (plus `supabase/tests/economy_security.test.sql`). It is **not applied to the
> remote project yet** — the owner must run `supabase db push` (or paste it in the
> dashboard SQL editor) and then re-run `scripts/check-remote-objects.sql`.

## 1. Objects present in generated types, absent from migrations

`types.ts` is generated from the **remote** database (`supabase gen types`), while the
migrations are the repo's source of truth. The following objects appear in the generated
types but in **none** of the 11 migration files (verified by grep across
`supabase/migrations/`):

| Object in `types.ts` | Kind | Shape exposed to the client | Risk |
| --- | --- | --- | --- |
| `debug_auth_uid` | **table** | `id`, `auth_uid`, `captured_at`, `client_ip`, `object_table`, `operation`, `note` | Stores auth UIDs + client IPs (PII) in a table reachable through PostgREST unless RLS denies it. |
| `debug_capture_auth_uid(p_note?, p_operation, p_table)` | **function** → `boolean` | Writes the caller's auth UID into the debug table | Callable debug hook; should not be in production. |
| `set_profile_balance(p_user_id, p_new_balance)` | **function** → `void` | Sets an arbitrary user's balance | If executable by `authenticated`/`anon`, it is a direct economy bypass. |

**Remote existence is UNVERIFIED.** There are no Supabase credentials in this
environment, so we cannot confirm whether these objects exist on the live project.
The generated types are evidence that they did exist when the types were last
generated, but that may be stale.

**Still UNVERIFIED as of 2026-12-15, no credentials available in this environment**
(no `supabase` CLI, no `SUPABASE_ACCESS_TOKEN`, no `.env` with a service key).
A ready-to-run read-only checklist is provided in
[`scripts/check-remote-objects.sql`](../scripts/check-remote-objects.sql) — run it in
the Supabase SQL editor and paste the output back to close this item.

### Exact checks to run (Supabase Dashboard or SQL editor)

1. Dashboard → **Database → Tables**: look for `public.debug_auth_uid`.
2. Dashboard → **Database → Functions**: look for `debug_capture_auth_uid` and
   `set_profile_balance`.
3. Or run this SQL (read-only):

```sql
-- tables
select c.relname as name, c.relrowsecurity as rls_enabled
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relname = 'debug_auth_uid';

-- functions + who can execute them
select p.proname,
       pg_get_function_identity_arguments(p.oid) as args,
       p.prosecdef as security_definer,
       has_function_privilege('anon', p.oid, 'EXECUTE')          as anon_can_execute,
       has_function_privilege('authenticated', p.oid, 'EXECUTE') as authenticated_can_execute
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in ('debug_capture_auth_uid', 'set_profile_balance', 'buy_item');

-- PII currently captured (if the table exists)
select count(*) from public.debug_auth_uid;
```

### Remediation if the objects exist remotely

```sql
drop function if exists public.debug_capture_auth_uid(text, text, text);
drop function if exists public.set_profile_balance(uuid, numeric);
drop table if exists public.debug_auth_uid;
```

Then regenerate the types (never hand-edit `types.ts`) and review the diff:

```bash
supabase gen types typescript --project-id yechisulpkleqnweyzpz --schema public \
  > src/integrations/supabase/types.ts
```

(`project_id` is from `supabase/config.toml`.) If the objects are intentionally kept,
restrict them instead: `revoke execute on function ... from public, anon, authenticated;`
and enable RLS on the table with no policies.

## 2. `buy_item` SECURITY DEFINER review

Definition (latest): `supabase/migrations/20260217062519_5ac1ad13-6752-425f-a3ce-c19e8faa276f.sql:5`
(earlier version: `20260216101906_463b4df7-c45e-4954-980d-c9eb858202a3.sql:72`).
Called from `src/components/market/MarketplaceSection.tsx:57` and
`src/components/market/CafeteriaSection.tsx:42`.

What it does well:

- `SECURITY DEFINER` with `SET search_path TO 'public', 'pg_temp', 'pg_catalog'` pinned.
- Locks the item and buyer rows with `FOR UPDATE`; validates stock and balance.

Concerns:

1. **Caller-supplied `_buyer_id` with no authorization check.** The function deducts from
   whichever profile id is passed. Any caller able to execute it can drain another
   user's balance by passing their id. It should derive the buyer from `auth.uid()`, or
   reject when `_buyer_id <> auth.uid()` and the caller is not an admin.
2. **No `GRANT`/`REVOKE` anywhere in the migrations** (0 matches). PostgreSQL grants
   `EXECUTE` on new functions to `PUBLIC` by default, so unless the remote project has
   revoked it, `anon` and `authenticated` can both call this balance-moving
   `SECURITY DEFINER` function.
3. The seller's balance is credited without validating `v_seller_id` is non-null or
   distinct from the buyer.

Recommended fix (in a new migration):

```sql
create or replace function public.buy_item(_item_id uuid, _quantity integer default 1)
returns table(transaction_id uuid, new_balance numeric, remaining_stock integer)
language plpgsql
security definer
set search_path to 'public', 'pg_temp', 'pg_catalog'
as $$ ... using auth.uid() as the buyer ... $$;

revoke execute on function public.buy_item(uuid, integer) from public, anon;
grant execute on function public.buy_item(uuid, integer) to authenticated;
```

## 3. Notes

- Do **not** hand-edit `types.ts` to hide this drift; regenerate it after the database
  is reconciled.
- Re-run the SQL above after any remediation to confirm the objects are gone and
  `buy_item` is no longer executable by `anon`.
