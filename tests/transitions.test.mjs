// Page switches (issue #35): the browser cross-fades from one page to the
// next, the header and footer stay still during the fade, and nav links
// load their page when the visitor touches or hovers over them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allPages, attrs, loadPage, pageCssRules, pageScripts } from './site.mjs';

/** Value of one property in a rule's declarations, or undefined. */
function declValue(decls, prop) {
  return decls.match(new RegExp(`(?:^|;)\\s*${prop}:\\s*([^;]+)`))?.[1].trim();
}

/** The @view-transition rules that turn on the cross-fade between pages. */
function pageFades(route) {
  return pageCssRules(route).filter(
    (r) => r.selector === '@view-transition' && declValue(r.decls, 'navigation') === 'auto',
  );
}

/**
 * True when one part of the selector picks the element itself: only its
 * tag, its classes and its attributes ('.siteheader[data-astro-cid-x]').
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
  return pageCssRules(route)
    .filter((r) => r.at.length === 0 && selectsElement(r.selector, tag, tagAttrs))
    .map((r) => declValue(r.decls, 'view-transition-name'))
    .filter(Boolean)
    .at(-1);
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
    // Astro's prefetch script reads each link's data-astro-prefetch value
    // (dataset.astroPrefetch).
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

  // A switch must be a full page load, so the page's own scripts, such as
  // the touch-screen Messenger script, run again (DESIGN.md, section 5).
  test(`${route}: page switches are full page loads, not Astro's ClientRouter`, () => {
    assert.equal(loadPage(route).meta('astro-view-transitions-enabled'), undefined);
  });
}
