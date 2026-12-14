// Removal of the temporary /order page (issue #21). Old /order links go to
// the Contact page through a permanent redirect in the Vercel configuration.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { allPages, loadPage, pageExists, parsePage, SITE_URL, sitemapUrls } from './site.mjs';

test('/order/ is not in the build', () => {
  assert.equal(pageExists('/order/'), false);
});

test('the sitemap lists the four inner pages and not /order', () => {
  const { pages } = sitemapUrls();
  for (const path of ['/menu/', '/gallery/', '/about/', '/contact/']) {
    assert.ok(pages.includes(SITE_URL + path), `sitemap is missing ${path}: ${pages.join(', ')}`);
  }
  const order = pages.filter((u) => /^\/order\/?$/.test(new URL(u).pathname));
  assert.deepEqual(order, [], 'sitemap lists /order');
});

/** True when a link goes to /order on this site ('/order', '/order/#x', or the full address). */
const toOrder = (href) => {
  if (!href) return false;
  const url = new URL(href, SITE_URL);
  return url.origin === SITE_URL && /^\/order\/?$/.test(url.pathname);
};

/** Links inside the first element of the page that the pattern matches. */
const linksInPart = (html, pattern) => parsePage(html.match(pattern)?.[0] ?? '').links;

const HEADER_NAV = /<nav\b[^>]*\bid="site-nav"[\s\S]*?<\/nav>/i;
const FOOTER_PAGES = /<ul\b[^>]*\bfoot__pages\b[\s\S]*?<\/ul>/i;
const INNER_PAGES = [
  ['Menu', '/menu'],
  ['Gallery', '/gallery'],
  ['About', '/about'],
  ['Contact', '/contact'],
];

for (const route of allPages()) {
  test(`${route}: no link to /order`, () => {
    const bad = loadPage(route).links.filter((l) => toOrder(l.href));
    assert.deepEqual(bad.map((l) => `${l.text} -> ${l.href}`), []);
  });

  for (const [part, pattern] of [['header nav', HEADER_NAV], ['footer pages', FOOTER_PAGES]]) {
    test(`${route}: the ${part} link Menu, Gallery, About, Contact, in that order`, () => {
      const links = linksInPart(loadPage(route).html, pattern);
      const got = links.map((l) => [l.text, l.href.replace(/\/$/, '')]);
      assert.deepEqual(got, INNER_PAGES);
    });
  }
}

for (const [label, path] of INNER_PAGES) {
  for (const [part, pattern] of [['header nav', HEADER_NAV], ['footer pages', FOOTER_PAGES]]) {
    test(`${path}/: the ${part} marks only "${label}" as the current page`, () => {
      const links = linksInPart(loadPage(path + '/').html, pattern);
      const current = links.filter((l) => l.attrs['aria-current'] === 'page').map((l) => l.text);
      assert.deepEqual(current, [label]);
    });
  }
}

test('home page: no header or footer nav link is marked as the current page', () => {
  const { html } = loadPage('/');
  for (const pattern of [HEADER_NAV, FOOTER_PAGES]) {
    const current = linksInPart(html, pattern).filter((l) => 'aria-current' in l.attrs);
    assert.deepEqual(current.map((l) => l.text), []);
  }
});

/* The Vercel configuration at the repo root. The redirect is permanent (308),
   the user's decision on issue #21, and covers /order and /order/. */
test('the Vercel configuration permanently redirects /order and /order/ to /contact', () => {
  const config = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
  for (const source of ['/order', '/order/']) {
    const rule = (config.redirects ?? []).find((r) => r.source === source);
    assert.ok(rule, `no redirect for ${source}`);
    assert.equal(rule.destination, '/contact', `${source} redirects to ${rule.destination}`);
    // Vercel: `permanent` left out or true gives 308; `statusCode`, if set, must be 308 too.
    assert.notEqual(rule.permanent, false, `${source} redirect is temporary`);
    if ('statusCode' in rule) assert.equal(rule.statusCode, 308);
  }
});
