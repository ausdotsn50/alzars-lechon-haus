// Phone order bar (issue #40): on phones, the Messenger Link sits in a bar
// fixed to the bottom of the screen, not in the header. From 56em the bar
// is hidden and the header's Messenger Link shows.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allPages, attrs, loadPage, MESSENGER_BASE, pageCssRules, parsePage } from './site.mjs';

/** Value of one property in a rule's declarations, or undefined. */
function declValue(decls, prop) {
  return decls.match(new RegExp(`(?:^|;)\\s*${prop}:\\s*([^;]+)`))?.[1].trim();
}

/** The elements with the class: [{ open tag attrs, inner HTML }]. Not nested. */
function elementsWithClass(html, cls) {
  const re = new RegExp(`<(\\w+)\\b([^>]*\\bclass="[^"]*\\b${cls}\\b[^"]*"[^>]*)>([\\s\\S]*?)<\\/\\1>`, 'gi');
  return [...html.matchAll(re)].map((m) => ({ attrs: attrs(`<${m[1]}${m[2]}>`), inner: m[3] }));
}

/** Rules whose selector names the class and no descendant. */
const rulesFor = (route, cls) =>
  pageCssRules(route).filter((r) =>
    r.selector.split(',').some((part) => new RegExp(`^\\.${cls}(\\[[\\w-]+\\])*$`).test(part.trim())),
  );

// The build may write (min-width: 56em) as (width>=56em).
const DESKTOP = /^@media\b.*\(\s*(?:min-width:\s*|width\s*>=\s*)56em\s*\)/;

for (const route of allPages()) {
  test(`${route}: one order bar, with the header's Messenger Link`, () => {
    const { html } = loadPage(route);
    const bars = elementsWithClass(html, 'orderbar');
    assert.equal(bars.length, 1, 'expected one order bar');
    const links = parsePage(bars[0].inner).links;
    assert.equal(links.length, 1, 'expected one link in the order bar');
    const [link] = links;
    assert.ok(link.href.startsWith(MESSENGER_BASE), `not a Messenger Link: ${link.href}`);
    assert.equal(link.text, 'Order via Messenger');

    const header = html.match(/<header\b[\s\S]*?<\/header>/i)?.[0] ?? '';
    const headerOrder = parsePage(header).links.filter((l) => l.href.startsWith(MESSENGER_BASE));
    assert.deepEqual(headerOrder.map((l) => l.href), [link.href]);
  });

  test(`${route}: the order bar is fixed to the bottom on phones and hidden from 56em`, () => {
    const rules = rulesFor(route, 'orderbar');
    const base = rules.filter((r) => r.at.length === 0);
    assert.ok(
      base.some((r) => declValue(r.decls, 'position') === 'fixed' && declValue(r.decls, 'bottom') === '0'),
      'no rule fixes the order bar to the bottom',
    );
    assert.ok(
      rules.some((r) => r.at.some((at) => DESKTOP.test(at)) && declValue(r.decls, 'display') === 'none'),
      'the order bar is not hidden from 56em',
    );
  });
}
