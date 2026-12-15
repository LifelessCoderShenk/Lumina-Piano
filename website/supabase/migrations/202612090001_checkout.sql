begin;

-- Payment identifiers only; card details stay with the payment provider.
create table public.license_payments (
  payment_id text primary key,
  user_id uuid references auth.users(id) on delete set null,
  status text not null check (status in ('paid', 'revoked')),
  created_at timestamptz not null default now()
);
create table public.checkout_attempts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  attempt_id uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now()
);
alter table public.license_payments enable row level security;
alter table public.checkout_attempts enable row level security;
revoke all on public.license_payments, public.checkout_attempts from public, anon, authenticated;

-- Serialize concurrent clicks and reuse Stripe's idempotency key for one hour.
create function public.reserve_license_checkout(p_user_id uuid)
returns table (attempt_id uuid, created_at timestamptz)
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.account_entitlements e where e.user_id = p_user_id for update;
  if not found then raise exception 'Account unavailable'; end if;
  if exists (select 1 from public.account_entitlements e where e.user_id = p_user_id and e.plan = 'lifetime') then
    return;
  end if;
  insert into public.checkout_attempts as a (user_id) values (p_user_id)
    on conflict (user_id) do update set
      attempt_id = case when a.created_at < now() - interval '1 hour' then gen_random_uuid() else a.attempt_id end,
      created_at = case when a.created_at < now() - interval '1 hour' then now() else a.created_at end;
  return query select a.attempt_id, a.created_at from public.checkout_attempts a where a.user_id = p_user_id;
end;
$$;

-- The server calls this only after verified Stripe payment/product validation.
-- Terminal revocations prevent late or repeated completion events restoring a refunded license.
create function public.apply_license_payment(p_user_id uuid, p_payment_id text, p_status text)
returns void language plpgsql security definer set search_path = '' as $$
declare existing_user uuid;
begin
  if p_status not in ('paid', 'revoked') or p_payment_id !~ '^pi_[A-Za-z0-9]+$' then
    raise exception 'Invalid payment';
  end if;
  perform 1 from public.account_entitlements where user_id = p_user_id for update;
  if not found then return; end if; -- Account was deleted; never recreate it from a webhook.
  insert into public.license_payments (payment_id, user_id, status)
    values (p_payment_id, p_user_id, p_status)
    on conflict (payment_id) do nothing;
  select user_id into existing_user from public.license_payments where payment_id = p_payment_id for update;
  if existing_user is distinct from p_user_id then raise exception 'Payment account mismatch'; end if;
  if p_status = 'revoked' then
    update public.license_payments set status = 'revoked' where payment_id = p_payment_id;
  end if;
  update public.account_entitlements set plan = case
    when exists (select 1 from public.license_payments where user_id = p_user_id and status = 'paid') then 'lifetime'
    else 'trial' end where user_id = p_user_id;
  if exists (select 1 from public.account_entitlements where user_id = p_user_id and plan = 'lifetime') then
    delete from public.checkout_attempts where user_id = p_user_id;
  end if;
end;
$$;
revoke all on function public.reserve_license_checkout(uuid) from public, anon, authenticated;
revoke all on function public.apply_license_payment(uuid, text, text) from public, anon, authenticated;
grant execute on function public.reserve_license_checkout(uuid) to service_role;
grant execute on function public.apply_license_payment(uuid, text, text) to service_role;
commit;
