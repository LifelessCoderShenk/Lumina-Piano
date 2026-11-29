import { spawnSync } from 'node:child_process';

// Print availability only, never connection strings, credentials, or tool errors.
const checks = [
  ['PostgreSQL dump tool', 'pg_dump', ['--version']],
  ['PostgreSQL restore tool', 'pg_restore', ['--version']],
  ['PostgreSQL query tool', 'psql', ['--version']],
];
let missing = 0;
for (const [label, command, args] of checks) {
  const result = spawnSync(command, args, { encoding: 'utf8', windowsHide: true, timeout: 10_000 });
  const available = !result.error && result.status === 0;
  console.log(`${available ? 'PASS' : 'MISSING'} ${label}`);
  if (!available) missing++;
}
const connectionReady = Boolean(process.env.PGSERVICE ||
  (process.env.PGHOST && process.env.PGUSER && process.env.PGDATABASE));
console.log(`${connectionReady ? 'SET' : 'MISSING'} PostgreSQL connection configuration (values hidden)`);
if (!connectionReady) missing++;
console.log('No database connection attempted. Tool availability does not verify credentials, backups, or restoration.');
process.exitCode = missing ? 1 : 0;
