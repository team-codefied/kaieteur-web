// Builds the Android debug APK: web build → cap sync → Gradle assembleDebug.
// Calls the Gradle wrapper by path, so it works in cmd, PowerShell and POSIX shells.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url));
const win = process.platform === 'win32';
const run = (cmd, args, cwd = root) => {
  // On Windows, .cmd/.bat files need a shell; pass one command string (no untrusted input here).
  const r = win ? spawnSync([cmd, ...args].join(' '), { cwd, stdio: 'inherit', shell: true }) : spawnSync(cmd, args, { cwd, stdio: 'inherit' });
  if (r.status !== 0) process.exit(r.status ?? 1);
};

run('pnpm', ['exec', 'astro', 'build']);
run('pnpm', ['exec', 'cap', 'sync', 'android']);
const android = join(root, 'android');
run(win ? `"${join(android, 'gradlew.bat')}"` : './gradlew', ['assembleDebug'], android);
console.log('\nAPK: ' + join(android, 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk'));
