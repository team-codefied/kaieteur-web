// Builds the signed Android App Bundle for Google Play: web build → cap sync → Gradle bundleRelease.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url));
const win = process.platform === 'win32';
const android = join(root, 'android');
if (!existsSync(join(android, 'keystore.properties'))) {
  console.error('Missing android/keystore.properties. See android/RELEASE.md.');
  process.exit(1);
}
const run = (cmd, args, cwd = root) => {
  const r = win ? spawnSync([cmd, ...args].join(' '), { cwd, stdio: 'inherit', shell: true }) : spawnSync(cmd, args, { cwd, stdio: 'inherit' });
  if (r.status !== 0) process.exit(r.status ?? 1);
};
run('pnpm', ['exec', 'astro', 'build']);
run('pnpm', ['exec', 'cap', 'sync', 'android']);
run(win ? `"${join(android, 'gradlew.bat')}"` : './gradlew', ['bundleRelease'], android);
console.log('\nUpload this to Play Console: ' + join(android, 'app', 'build', 'outputs', 'bundle', 'release', 'app-release.aab'));
