// Full-page screenshots of each page at five widths (issue #32), saved to
// layout-screenshots/ as <page>-<width>.png. Git ignores the folder, and the
// CI workflow uploads it with the run. For every UI ticket, look through
// the screenshots before you call the work done.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { PAGES, shotsDir, withTab } from './browser.mjs';

const SHOT_WIDTHS = [320, 375, 768, 1024, 1440];

/** In the page: load every lazy image, then wait until all images are drawn. */
async function loadImages() {
  const imgs = [...document.images];
  for (const img of imgs) img.loading = 'eager';
  await Promise.all(imgs.map((img) => img.decode().catch(() => {})));
}

// Start from an empty folder, so a run that stops halfway leaves no
// screenshots from an older run beside the new ones.
rmSync(shotsDir(), { recursive: true, force: true });
mkdirSync(shotsDir(), { recursive: true });

for (const route of PAGES) {
  const slug = route === '/' ? 'home' : route.replaceAll('/', '');
  test(`screenshots of ${route}`, async () => {
    await withTab(async (tab) => {
      for (const w of SHOT_WIDTHS) {
        await tab.setWidth(w);
        await tab.load(route);
        await tab.run(loadImages);
        const { data } = await tab.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
        const file = join(shotsDir(), `${slug}-${w}.png`);
        assert.ok(data.length > 0, `empty screenshot: ${file}`);
        writeFileSync(file, Buffer.from(data, 'base64'));
      }
    });
  });
}
