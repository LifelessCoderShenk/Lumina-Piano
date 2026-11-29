import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

// Real PostgreSQL SQL execution in isolated memory. No hosted project connection.
// Minimal Auth fixture: this does not test Supabase's OAuth server or tokens.
const first = '00000000-0000-0000-0000-000000000001';
const second = '00000000-0000-0000-0000-000000000002';
let database = await PGlite.create();
try {
  await database.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid$$;
    grant usage on schema auth, public to authenticated, anon;
    grant execute on function auth.uid() to authenticated, anon;
    insert into auth.users values ('${first}');
  `);
  await database.exec(await readFile(new URL('../supabase/migrations/202611090001_accounts.sql', import.meta.url), 'utf8'));
  assert.equal((await database.query('select plan from public.account_entitlements')).rows[0].plan, 'trial');
  await database.query('insert into auth.users values ($1)', [second]);
  assert.equal((await database.query('select count(*)::int as count from public.account_entitlements')).rows[0].count, 2);
  console.log('PASS migration backfill and new-user trial trigger');

  const snapshot = await database.dumpDataDir();
  await database.close();
  database = await PGlite.create({ loadDataDir: snapshot });
  await database.exec(await readFile(new URL('../supabase/verify-restored-accounts.sql', import.meta.url), 'utf8'));
  assert.equal((await database.query('select count(*)::int as count from public.account_entitlements')).rows[0].count, 2);
  console.log('PASS disposable database snapshot and restore');

  await database.exec(`set role authenticated; set "request.jwt.claim.sub" = '${first}';`);
  assert.deepEqual((await database.query('select user_id, plan from public.account_entitlements')).rows,
    [{ user_id: first, plan: 'trial' }]);
  for (const sql of [
    "update public.account_entitlements set plan = 'lifetime'",
    'delete from public.account_entitlements',
    `insert into public.account_entitlements (user_id) values ('${first}')`,
  ]) {
    await assert.rejects(database.exec(sql), /permission denied/);
  }
  await database.exec('reset role; set role anon;');
  await assert.rejects(database.query('select * from public.account_entitlements'), /permission denied/);
  await database.exec('reset role;');
  console.log('PASS restored RLS isolates accounts and denies public access and plan tampering');

  await database.query('delete from auth.users where id = $1', [first]);
  assert.deepEqual((await database.query('select user_id from public.account_entitlements')).rows, [{ user_id: second }]);
  await database.exec(await readFile(new URL('../supabase/verify-restored-accounts.sql', import.meta.url), 'utf8'));
  console.log('PASS deleting a disposable auth user cascades only its entitlement');
} finally {
  await database.close();
}
console.log('Local recovery checks passed. Hosted backup, provider deletion, and OAuth remain separate checks.');
