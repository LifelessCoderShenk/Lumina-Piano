-- Run against a separate restored test project, not the live account database.
-- Read-only structural checks; no user emails, tokens or personal rows returned.
begin transaction read only;

do $$
begin
  if to_regclass('public.account_entitlements') is null then
    raise exception 'Missing account_entitlements table';
  end if;
  if not exists (
    select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relname = 'account_entitlements' and c.relrowsecurity
  ) then
    raise exception 'Account row-level security is disabled';
  end if;
  if not exists (
    select 1 from pg_policies where schemaname = 'public'
      and tablename = 'account_entitlements' and policyname = 'Read own entitlement'
  ) then
    raise exception 'Missing account read policy';
  end if;
  if not exists (
    select 1 from pg_trigger where tgrelid = 'auth.users'::regclass
      and tgname = 'create_lumina_trial' and tgenabled <> 'D'
  ) then
    raise exception 'Missing or disabled new-account trial trigger';
  end if;
  if exists (
    select 1 from public.account_entitlements e
    left join auth.users u on u.id = e.user_id where u.id is null
  ) then
    raise exception 'Restored entitlement has no matching auth user';
  end if;
  if exists (
    select 1 from auth.users u
    left join public.account_entitlements e on e.user_id = u.id where e.user_id is null
  ) then
    raise exception 'Restored auth user is missing an entitlement';
  end if;
  if exists (select 1 from public.account_entitlements where plan not in ('trial', 'lifetime')) then
    raise exception 'Unexpected restored plan';
  end if;
end $$;

select 'Structural account checks passed; functional sign-in and RLS tests still required.' as result;
rollback;
