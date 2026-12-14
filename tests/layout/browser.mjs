// Helpers for the browser layout checks (issue #32). tests/layout/run.mjs
// starts the preview server and headless Chrome, then runs each
// tests/layout/*.test.mjs file with these environment values:
//
//   LAYOUT_BASE      address of the preview server (http://127.0.0.1:port)
//   LAYOUT_CDP_PORT  Chrome's DevTools protocol port
//   LAYOUT_SHOTS     folder for the screenshots
//
// A check opens a tab with withTab(), sets a width, loads a page, and runs a
// function in the page with tab.run(). The function goes to the page as
// text, so it can use only its own arguments and the page's globals.
//
// Gotchas, from measuring issue #42 by hand:
// - A script focus() does not match :focus-visible in headless Chrome.
// - getBoundingClientRect is relative to the window. Compare sizes between
//   runs, not positions, unless the scroll position is the same.
// - Wait for document.fonts.ready before you measure text (load() does).
// - Below 56em the home size picker shows one card at a time.

import assert from 'node:assert/strict';

/** The five pages of the site. */
export const PAGES = ['/', '/menu/', '/gallery/', '/about/', '/contact/'];

/** The narrowest and widest window the site supports (DESIGN.md). */
export const MIN_WIDTH = 320;
export const MAX_WIDTH = 1440;

/** The window height for every check. Only the width changes. */
const HEIGHT = 900;

/* Below 56em the site shows its phone layout. There the tab acts as a
   touch screen, as a phone does: (pointer: coarse) and (hover: none) match.
   From 56em up it has a mouse. */
const PHONE_BELOW_PX = 56 * 16;

function env(name) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set: run the layout checks with \`npm run test:layout\``);
  return value;
}

/** The folder for the screenshots. */
export const shotsDir = () => env('LAYOUT_SHOTS');

/**
 * Every width from 320px to 1440px in steps of 10px, plus the widths on
 * each side of the page's own width breakpoints (`extra`). A 10px step can
 * miss a gap of 1px at a breakpoint: the #42 rule stops at 339.98px.
 */
export function widths(extra = []) {
  const out = new Set();
  for (let w = MIN_WIDTH; w <= MAX_WIDTH; w += 10) out.add(w);
  for (const w of extra) if (w >= MIN_WIDTH && w <= MAX_WIDTH) out.add(w);
  return [...out].sort((a, b) => a - b);
}

/**
 * Open a new tab in the Chrome that run.mjs started. Returns:
 *   send(method, params)  send a DevTools protocol command, and get its result
 *   setWidth(px)          set the window width, at the fixed height
 *   load(route)           load a page and wait for its load event and fonts
 *   run(fn, ...args)      run fn(...args) in the page, and get its value
 *   close()               close the tab
 */
export async function openTab() {
  const port = env('LAYOUT_CDP_PORT');
  const base = env('LAYOUT_BASE');
  const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', () => reject(new Error('cannot connect to Chrome')), { once: true });
  });

  let lastId = 0;
  const pending = new Map();
  const waiters = new Map(); // event name -> [resolve]
  ws.addEventListener('message', (e) => {
    const msg = JSON.parse(e.data);
    if (msg.id) {
      const p = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) p?.reject(new Error(`${p.method}: ${msg.error.message}`));
      else p?.resolve(msg.result);
    } else if (waiters.has(msg.method)) {
      for (const resolve of waiters.get(msg.method)) resolve(msg.params);
      waiters.delete(msg.method);
    }
  });
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = ++lastId;
      pending.set(id, { resolve, reject, method });
      ws.send(JSON.stringify({ id, method, params }));
    });
  const next = (event) =>
    new Promise((resolve) => waiters.set(event, [...(waiters.get(event) ?? []), resolve]));

  const run = async (fn, ...args) => {
    const expression = `(${fn})(...${JSON.stringify(args)})`;
    const { result, exceptionDetails } = await send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (exceptionDetails) {
      throw new Error(`in the page: ${exceptionDetails.exception?.description ?? exceptionDetails.text}`);
    }
    return result.value;
  };

  await send('Page.enable');
  // No motion: transitions and animations do not move things while they
  // are measured (DESIGN.md, section 7).
  await send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
  });

  let touch;
  const setWidth = async (px) => {
    const phone = px < PHONE_BELOW_PX;
    if (phone !== touch) {
      touch = phone;
      await send('Emulation.setTouchEmulationEnabled', phone ? { enabled: true, maxTouchPoints: 5 } : { enabled: false });
    }
    await send('Emulation.setDeviceMetricsOverride', { width: px, height: HEIGHT, deviceScaleFactor: 1, mobile: false });
    await run(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  };

  const load = async (route) => {
    const loaded = next('Page.loadEventFired');
    const { errorText } = await send('Page.navigate', { url: new URL(route, base).href });
    if (errorText) throw new Error(`cannot load ${route}: ${errorText}`);
    await loaded;
    await run(() => document.fonts.ready.then(() => undefined));
  };

  const close = async () => {
    ws.close();
    await fetch(`http://127.0.0.1:${port}/json/close/${target.id}`).catch(() => {});
  };

  await setWidth(MIN_WIDTH);
  return { send, setWidth, load, run, close };
}

/** Run fn(tab) with a new tab, and close the tab after it, also when fn throws. */
export async function withTab(fn) {
  const tab = await openTab();
  try {
    return await fn(tab);
  } finally {
    await tab.close();
  }
}

/** A length in px, rounded to 2 decimals, for a failure message ('41.03px'). */
export const px = (n) => `${Math.round(n * 100) / 100}px`;

/**
 * Fail with one line for each failure found on a page. `found` maps a
 * width to [{ key, message }], where the key names the element and the
 * rule. Give the widths in order. A line shows the first width's message
 * and how many more widths fail the same way.
 */
export function assertNoFailures(route, found) {
  const lines = failureLines(route, found);
  assert.equal(lines.length, 0, '\n' + lines.join('\n'));
}

/** The failure lines for assertNoFailures. */
function failureLines(route, found) {
  const byKey = new Map();
  for (const [w, list] of found) {
    for (const { key, message } of list) {
      if (!byKey.has(key)) byKey.set(key, { message, widths: [] });
      const ws = byKey.get(key).widths;
      if (ws.at(-1) !== w) ws.push(w);
    }
  }
  return [...byKey.values()].map(({ message, widths: ws }) => {
    const more = ws.length > 1 ? ` (also at ${ws.length - 1} more width${ws.length > 2 ? 's' : ''}, up to ${ws.at(-1)}px)` : '';
    return `${route} at ${ws[0]}px: ${message}${more}`;
  });
}
