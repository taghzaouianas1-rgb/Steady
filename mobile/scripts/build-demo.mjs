// Rebuilds the browser demo: run `npm run demo` inside /mobile, then commit and push.
import { execSync } from 'node:child_process';
import { cpSync, rmSync, copyFileSync } from 'node:fs';

process.chdir(new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
for (const file of ['dates.js', 'progress.js']) copyFileSync(`../server/src/domain/${file}`, `src/lib/demo/${file}`);
rmSync('../demo', { recursive: true, force: true });
execSync('npx expo export --platform web --output-dir ../demo --clear', {
  stdio: 'inherit',
  env: { ...process.env, EXPO_PUBLIC_DEMO: '1' },
});
// Lets a page refresh work on GitHub Pages.
cpSync('../demo/index.html', '../404.html');
