// Runs the browser layout checks (issue #32): `npm run test:layout`.
//
// The checks in tests/*.test.mjs read the HTML and CSS text, so they cannot
// measure what a browser draws. This runner serves dist/ with `astro
// preview`, starts headless Chrome, and runs every tests/layout/*.test.mjs
// file with node:test. Each check opens a tab through the Chrome DevTools
// protocol (./browser.mjs), sets a window width, loads a page and measures
// it. Chrome only: no WebKit and no Playwright.
//
// Build the site first (`npm run test:layout` does). The server and the
// browser stop when the run ends, also when a check fails or the run is
// stopped with Ctrl-C.
//
// Environment:
//   CHROME   path of the Chrome binary, when it is not in the usual place
//   Arguments go to `node --test`, for example --test-name-pattern="contact".

import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const HERE = fileURLToPath(new URL('./', import.meta.url));

/** The folder for the screenshots. Git ignores it, and CI uploads it. */
const SHOTS = join(ROOT, 'layout-screenshots');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** The Chrome binary: $CHROME, else the usual place on macOS or Linux. */
function chromePath() {
  if (process.env.CHROME) return process.env.CHROME;
  if (process.platform === 'darwin') {
    return '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  }
  for (const name of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser']) {
    const found = spawnSync('which', [name], { encoding: 'utf8' }).stdout.trim();
    if (found) return found;
  }
  throw new Error('No Chrome found. Set CHROME to the path of the Chrome binary.');
}

/** A free TCP port on 127.0.0.1. */
function freePort() {
  return new Promise((resolve, reject) => {
    const s = createServer();
    s.on('error', reject);
    s.listen(0, '127.0.0.1', () => {
      const { port } = s.address();
      s.close(() => resolve(port));
    });
  });
}

/** Wait until the check returns a value. Throw after the time limit, or when the child stops first. */
async function waitFor(what, child, check, ms = 30_000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (child.exitCode !== null) throw new Error(`${what} stopped with code ${child.exitCode}`);
    const value = await check().catch(() => undefined);
    if (value) return value;
    await sleep(100);
  }
  throw new Error(`timed out waiting for ${what}`);
}

const children = new Set();

/** Start a child process that the runner stops at the end. */
function start(cmd, args) {
  const child = spawn(cmd, args, { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
  children.add(child);
  child.on('exit', () => children.delete(child));
  return child;
}

/** Stop a child: SIGTERM, then SIGKILL after 5 seconds. */
async function stop(child) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  const exited = new Promise((r) => child.once('exit', r));
  child.kill('SIGTERM');
  const timer = setTimeout(() => child.kill('SIGKILL'), 5000);
  await exited;
  clearTimeout(timer);
}

if (!existsSync(join(ROOT, 'dist', 'index.html'))) {
  console.error('No build in dist/. Run `npm run test:layout`, which builds the site first.');
  process.exit(1);
}

const profile = mkdtempSync(join(tmpdir(), 'layout-chrome-'));

/** Stop the server, the browser and the test run, and remove Chrome's temporary profile. */
async function cleanUp() {
  await Promise.all([...children].map(stop));
  rmSync(profile, { recursive: true, force: true });
}

// A stop signal cleans up too, then exits with the usual code for the
// signal (128 + its number). If the runner itself crashes, the exit hook
// still stops the children.
for (const [signal, exitCode] of Object.entries({ SIGHUP: 129, SIGINT: 130, SIGTERM: 143 })) {
  process.on(signal, () => cleanUp().finally(() => process.exit(exitCode)));
}
process.on('exit', () => {
  for (const child of children) child.kill('SIGKILL');
});

let code = 1;
try {
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  // --ignore-lock: Astro 7 does not start a second preview server while
  // another one runs (for example `astro preview --background`). This one
  // is the run's own.
  const server = start(join(ROOT, 'node_modules', '.bin', 'astro'), [
    'preview', '--ignore-lock', '--host', '127.0.0.1', '--port', String(port),
  ]);
  await waitFor(`astro preview on ${base}`, server, async () => (await fetch(base + '/')).ok);

  // Port 0: Chrome picks a free port and writes it to DevToolsActivePort.
  // GitHub's Ubuntu runners do not allow Chrome's sandbox, so CI runs
  // without it. The pages are the site's own build.
  const chrome = start(chromePath(), [
    '--headless=new',
    '--remote-debugging-port=0',
    '--no-first-run',
    '--no-default-browser-check',
    '--hide-scrollbars',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows',
    ...(process.env.CI ? ['--no-sandbox'] : []),
    `--user-data-dir=${profile}`,
    'about:blank',
  ]);
  const cdpPort = await waitFor('Chrome', chrome, async () =>
    readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0].trim(),
  );

  const files = readdirSync(HERE)
    .filter((f) => f.endsWith('.test.mjs'))
    .sort()
    .map((f) => join(HERE, f));
  const run = spawn(process.execPath, ['--test', '--test-concurrency=1', '--test-timeout=300000', ...process.argv.slice(2), ...files], {
    cwd: ROOT,
    stdio: 'inherit',
    env: { ...process.env, LAYOUT_BASE: base, LAYOUT_CDP_PORT: cdpPort, LAYOUT_SHOTS: SHOTS },
  });
  children.add(run);
  code = await new Promise((r) => run.on('exit', (c) => r(c ?? 1)));
} catch (err) {
  console.error(err);
} finally {
  await cleanUp();
}
process.exit(code);
