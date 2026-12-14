// Page switches (issue #35): the browser cross-fades from one page to the
// next, the header and footer stay still during the fade, and nav links
// load their page when the visitor touches or hovers over them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allPages, attrs, loadPage, pageCssRules, readDist, SITE_URL } from './site.mjs';

/** The @view-transition rules that turn on the cross-fade between pages. */
function pageFades(route) {
  return pageCssRules(route).filter(
    (r) => r.selector === '@view-transition' && /(?:^|;)\s*navigation:\s*auto\b/.test(r.decls),
  );
}

/**
 * True when one part of the selector picks the element itself: only its
 * tag, its classes and attributes it carries ('.siteheader[data-astro-cid-x]').
 */
function selectsElement(selector, tag, tagAttrs) {
  const classes = (tagAttrs.class ?? '').split(/\s+/);
  return selector.split(',').some((part) => {
    const m = part.trim().match(/^([a-z][\w-]*)?((?:\.[\w-]+|\[[\w-]+\])+)$/i);
    if (!m || (m[1] && m[1].toLowerCase() !== tag)) return false;
    return [...m[2].matchAll(/\.([\w-]+)|\[([\w-]+)\]/g)].every(([, cls, attr]) =>
      cls ? classes.includes(cls) : attr.toLowerCase() in tagAttrs,
    );
  });
}

/** The view-transition-name of the first <tag> on the page, at any screen size. */
function transitionName(route, tag) {
  const { html } = loadPage(route);
  const open = html.match(new RegExp(`<${tag}\\b[^>]*>`, 'i'));
  assert.ok(open, `page has no <${tag}>`);
  const tagAttrs = attrs(open[0]);
  const names = pageCssRules(route)
    .filter((r) => r.at.length === 0 && selectsElement(r.selector, tag, tagAttrs))
    .map((r) => r.decls.match(/(?:^|;)\s*view-transition-name:\s*([\w-]+)/)?.[1])
    .filter(Boolean);
  return names.at(-1);
}

/**
 * The JavaScript a page runs: its inline module scripts, the site's script
 * files it loads, and the files those import.
 */
function pageScripts(route) {
  const { html } = loadPage(route);
  const out = [];
  const seen = new Set();
  const load = (path) => {
    if (seen.has(path)) return;
    seen.add(path);
    const js = readDist(path.replace(/^\//, ''));
    out.push(js);
    for (const m of js.matchAll(/\bimport\s*(?:[\w${},*\s]+from\s*)?["']([^"']+)["']/g)) {
      const url = new URL(m[1], new URL(path, SITE_URL));
      if (url.origin === new URL(SITE_URL).origin) load(url.pathname);
    }
  };
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const a = attrs(`<script ${m[1]}>`);
    if (a.src) {
      const url = new URL(a.src, SITE_URL);
      if (url.origin === new URL(SITE_URL).origin) load(url.pathname);
    } else {
      out.push(m[2]);
    }
  }
  return out;
}

for (const route of allPages()) {
  test(`${route}: header and footer links to site pages load on hover or touch`, () => {
    const page = loadPage(route);
    const internal = [...page.linksIn('header'), ...page.linksIn('footer')].filter(
      (l) => l.href?.startsWith('/') && !l.href.startsWith('//'),
    );
    assert.ok(internal.length > 0, 'no links to site pages in the header or footer');
    for (const l of internal) {
      assert.ok(
        'data-astro-prefetch' in l.attrs && l.attrs['data-astro-prefetch'] !== 'false',
        `no prefetch on ${l.href} (${l.text || 'logo'})`,
      );
    }
    assert.ok(
      pageScripts(route).some((js) => js.includes('astroPrefetch')),
      'the page does not load the Astro prefetch script',
    );
  });

  test(`${route}: the header and footer stay still during the fade`, () => {
    const header = transitionName(route, 'header');
    const footer = transitionName(route, 'footer');
    assert.ok(header && header !== 'none', 'the header has no view-transition-name');
    assert.ok(footer && footer !== 'none', 'the footer has no view-transition-name');
    assert.notEqual(header, footer, 'the header and footer share a view-transition-name');
  });

  test(`${route}: a page switch cross-fades to the next page`, () => {
    assert.ok(pageFades(route).length > 0, 'no @view-transition { navigation: auto }');
  });

  test(`${route}: with reduced motion, pages switch with no fade`, () => {
    for (const rule of pageFades(route)) {
      assert.ok(
        rule.at.some((at) => /^@media\b.*\(\s*prefers-reduced-motion:\s*no-preference\s*\)/.test(at)),
        `the fade also runs with reduced motion: ${[...rule.at, rule.selector].join(' ')}`,
      );
    }
  });

  // Astro's ClientRouter swaps pages with script, so a page's own scripts do
  // not run again after a switch. The touch-screen Messenger script must run
  // on every page load, so the cross-fade is the browser's own.
  test(`${route}: the touch-screen Messenger script runs on a full page load`, () => {
    const page = loadPage(route);
    assert.equal(page.meta('astro-view-transitions-enabled'), undefined, 'the page uses Astro ClientRouter');
    assert.ok(
      pageScripts(route).some((js) => /\(pointer:\s*coarse\)/.test(js) && /removeAttribute\(\s*[`'"]target[`'"]\s*\)/.test(js)),
      'the page does not load the script that opens Messenger links in the same tab on touch screens',
    );
  });
}
