import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

const db = await PGlite.create();
const a = '00000000-0000-0000-0000-000000000001';
const b = '00000000-0000-0000-0000-000000000002';
try {
  await db.exec(`create role anon; create role authenticated; create role service_role;
    create schema auth; create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    grant usage on schema auth, public to anon, authenticated, service_role;
    insert into auth.users values ('${a}'), ('${b}');`);
  for (const file of ['202611090001_accounts.sql', '202612090001_checkout.sql']) {
    await db.exec(await readFile(new URL(`../supabase/migrations/${file}`, import.meta.url), 'utf8'));
  }
  const apply = (user, id, status) => db.query('select public.apply_license_payment($1,$2,$3)', [user, id, status]);
  const plan = async user => (await db.query('select plan from account_entitlements where user_id=$1', [user])).rows[0]?.plan;
  const reserve = async () => (await db.query('select * from reserve_license_checkout($1)', [a])).rows;
  const initial = await reserve();
  assert.deepEqual(await reserve(), initial, 'Repeated clicks must reuse their checkout attempt');
  await db.exec("update checkout_attempts set created_at=now()-interval '2 hours'");
  assert.notEqual((await reserve())[0].attempt_id, initial[0].attempt_id);
  await apply(a, 'pi_first', 'paid');
  await apply(a, 'pi_first', 'paid');
  assert.equal(await plan(a), 'lifetime');
  assert.equal(await plan(b), 'trial');
  assert.deepEqual(await reserve(), [], 'Paid accounts cannot start a second checkout');
  await assert.rejects(apply(b, 'pi_first', 'paid'), /Payment account mismatch/);
  assert.equal(await plan(b), 'trial');
  await apply(a, 'pi_first', 'revoked');
  await apply(a, 'pi_first', 'paid');
  assert.equal(await plan(a), 'trial', 'Late completion must not undo refund');
  await apply(a, 'pi_earlyrefund', 'revoked');
  await apply(a, 'pi_earlyrefund', 'paid');
  assert.equal(await plan(a), 'trial');
  await apply(a, 'pi_repurchase', 'paid');
  await apply(a, 'pi_first', 'revoked');
  assert.equal(await plan(a), 'lifetime', 'Old refund must not revoke a new purchase');
  console.log('PASS payment idempotency, refund ordering, repurchase, account binding, checkout reuse');
  await db.exec(`set role authenticated; set "request.jwt.claim.sub"='${b}';`);
  await assert.rejects(apply(b, 'pi_forged', 'paid'), /permission denied/);
  await assert.rejects(reserve(), /permission denied/);
  await assert.rejects(db.query('select * from license_payments'), /permission denied/);
  await assert.rejects(db.exec("update account_entitlements set plan='lifetime'"), /permission denied/);
  assert.deepEqual((await db.query('select user_id from account_entitlements')).rows, [{ user_id: b }]);
  await db.exec('reset role; set role service_role;');
  await apply(b, 'pi_service', 'paid');
  await db.exec('reset role;');
  assert.equal(await plan(b), 'lifetime');
  await db.query('delete from auth.users where id=$1', [a]);
  await apply(a, 'pi_repurchase', 'paid');
  assert.equal(await plan(a), undefined);
  assert.equal((await db.query("select user_id from license_payments where payment_id='pi_repurchase'")).rows[0].user_id, null);
  console.log('PASS server-only mutation, user isolation, deleted-account replay');
} finally { await db.close(); }
