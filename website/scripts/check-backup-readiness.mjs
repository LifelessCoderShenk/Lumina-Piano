import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

// Portable tools stay outside the website bundle and require no Windows service.
const portableBin = fileURLToPath(new URL('../../.tmp/postgresql-tools/pgsql/bin/', import.meta.url));
const toolsDirectory = process.env.PGTOOLS_BIN ||
  (process.platform === 'win32' && existsSync(join(portableBin, 'pg_dump.exe')) ? portableBin : null);

// Print availability only, never connection strings, credentials, or tool errors.
const checks = [
  ['PostgreSQL dump tool', 'pg_dump', ['--version']],
  ['PostgreSQL restore tool', 'pg_restore', ['--version']],
  ['PostgreSQL query tool', 'psql', ['--version']],
];
let missing = 0;
for (const [label, command, args] of checks) {
  const executable = toolsDirectory
    ? join(toolsDirectory, `${command}${process.platform === 'win32' ? '.exe' : ''}`)
    : command;
  const result = spawnSync(executable, args, { encoding: 'utf8', windowsHide: true, timeout: 10_000 });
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
