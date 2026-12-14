// Shared parts on every page (issue #16): header, footer, final call to
// action, and the site-wide text and prototype rules.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { allPages, decodeEntities, DIST, loadPage, MESSENGER_BASE, parsePage, readDist } from './site.mjs';

const BUSINESS = "Alzar's Lechon Haus";

/** Alt text of the images inside the home link ('/') of the first <tag>. */
function homeLogoAlts(route, tag) {
  const { html } = loadPage(route);
  const part = html.match(new RegExp(`<${tag}\\b[\\s\\S]*?<\\/${tag}>`, 'i'))?.[0] ?? '';
  const home = part.match(/<a\b[^>]*\bhref="\/"[^>]*>[\s\S]*?<\/a>/i)?.[0];
  assert.ok(home, `${tag} has no home link`);
  return parsePage(home).images.map((i) => i.alt);
}

/** Any address that opens a Messenger chat: m.me, messenger.com, the app schemes. */
const MESSENGER_ADDRESS = /^(https?:\/\/([\w-]+\.)?(m\.me|messenger\.com)\b|fb-messenger:|fb:\/\/messag|https?:\/\/([\w-]+\.)?facebook\.com\/messages)/i;

const VARIANT_QUERY = /[?&]variant=|searchParams\.get\(\s*['"`]variant['"`]/;
const SWITCHER = /data-proto\b|proto__|Prototype variants|proto:variant|data-tex-in|data-variant/i;

test('no built script has the variant switcher or a ?variant= reference', () => {
  const scripts = readdirSync(join(DIST, '_astro')).filter((f) => f.endsWith('.js'));
  for (const f of scripts) {
    const js = readDist(`_astro/${f}`);
    assert.doesNotMatch(js, VARIANT_QUERY, `variant query in ${f}`);
    assert.doesNotMatch(js, SWITCHER, `variant switcher in ${f}`);
  }
});

test('the build has pages to check', () => {
  assert.ok(allPages().includes('/'), `pages found: ${allPages().join(', ')}`);
});

for (const route of allPages()) {
  test(`${route}: header logo links home with the business name as alt text`, () => {
    assert.deepEqual(homeLogoAlts(route, 'header'), [BUSINESS]);
  });

  test(`${route}: no confetti and no sparks, in the final call to action or anywhere`, () => {
    const { html } = loadPage(route);
    assert.doesNotMatch(html, /confetti|spark/i);
  });

  test(`${route}: no middot in the page text`, () => {
    const { text, html } = loadPage(route);
    assert.ok(!text.includes('\u00B7'), `middot in text: …${text.slice(Math.max(0, text.indexOf('\u00B7') - 40), text.indexOf('\u00B7') + 40)}…`);
    // Generated text too (CSS content, attributes such as alt and aria-label).
    assert.ok(!decodeEntities(html).replace(/&middot;/g, '\u00B7').includes('\u00B7'), 'middot in the page source');
  });

  test(`${route}: no variant switcher and no ?variant= reference`, () => {
    const { html } = loadPage(route);
    assert.doesNotMatch(html, VARIANT_QUERY, 'variant query reference');
    assert.doesNotMatch(html, SWITCHER, 'prototype variant switcher or layers');
  });

  test(`${route}: every Messenger Link starts with the Messenger base address`, () => {
    const { links, messengerLinks } = loadPage(route);
    const toMessenger = links.filter((l) => MESSENGER_ADDRESS.test(l.href ?? ''));
    assert.ok(toMessenger.length > 0, 'page has no Messenger Link');
    for (const { href } of toMessenger) {
      assert.ok(href === MESSENGER_BASE || href.startsWith(MESSENGER_BASE + '?'), `Messenger Link not on ${MESSENGER_BASE}: ${href}`);
    }
    assert.equal(messengerLinks.length, toMessenger.length, 'messengerLinks misses a Messenger Link');
  });

  test(`${route}: footer logo links home with the business name as alt text`, () => {
    assert.deepEqual(homeLogoAlts(route, 'footer'), [BUSINESS]);
  });
}
