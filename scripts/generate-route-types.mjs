// Regenerate `.expo/types/router.d.ts` (Expo Router typed routes) directly from
// the filesystem, bypassing Metro's incremental watch handler — which, on
// Windows (@expo/cli SDK 57), mixes backslash paths into its `startsWith('../')`
// guard and leaks non-route files (e.g. `/../features/...`) into the types.
//
// Usage: node scripts/generate-route-types.mjs   (also wired into `npm run typecheck`)

import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const projectRoot = process.cwd();
const appRoot = path.join(projectRoot, 'src', 'app');

// Must be set before the typed-routes module is required (it captures it at import).
process.env.EXPO_ROUTER_APP_ROOT = appRoot;

// Resolve @expo/router-server the same way @expo/cli does (it may be nested).
const expoRequire = createRequire(path.join(projectRoot, 'node_modules', 'expo', 'package.json'));
const cliRequire = createRequire(expoRequire.resolve('@expo/cli/package.json'));
const { regenerateDeclarations } = cliRequire('@expo/router-server/build/typed-routes');

const outDir = path.join(projectRoot, '.expo', 'types');
fs.mkdirSync(outDir, { recursive: true });

const outFile = path.join(outDir, 'router.d.ts');
const before = fs.existsSync(outFile) ? fs.statSync(outFile).mtimeMs : 0;

// The generator is debounced (~1s); poll until the file is (re)written.
regenerateDeclarations(outDir);

const startedAt = Date.now();
const timer = setInterval(() => {
  const written = fs.existsSync(outFile) && fs.statSync(outFile).mtimeMs > before;
  if (written) {
    clearInterval(timer);
    console.log(`Regenerated ${path.relative(projectRoot, outFile)}`);
  } else if (Date.now() - startedAt > 10_000) {
    clearInterval(timer);
    console.error('Timed out waiting for router.d.ts to be regenerated.');
    process.exitCode = 1;
  }
}, 100);
