// Launch fixes (issue #15): the share image and the site address.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { distFileExists, loadPage, sitemapUrls, SITE_URL } from './site.mjs';

test('home page og:image is an absolute address on the Vercel site', () => {
  const { ogImage } = loadPage('/');
  assert.ok(ogImage, 'home page has no og:image');
  assert.equal(new URL(ogImage).origin, SITE_URL);
});

test('home page og:image names a file that exists in the build output', () => {
  const { ogImage } = loadPage('/');
  assert.ok(distFileExists(ogImage), `missing file for og:image ${ogImage}`);
});

test('home page og:image is the default /og-default.jpg on the Vercel address', () => {
  const { ogImage } = loadPage('/');
  assert.equal(ogImage, 'https://alzars-lechon-haus.vercel.app/og-default.jpg');
});

test('sitemap uses the Vercel address', () => {
  const { index, pages } = sitemapUrls();
  assert.ok(index.length > 0, 'sitemap index lists no sitemap');
  assert.ok(pages.length > 0, 'sitemap lists no page');
  for (const url of [...index, ...pages]) {
    assert.equal(new URL(url).origin, SITE_URL, `sitemap address not on Vercel: ${url}`);
  }
});
