// Fonts load once and draw ₱ on the first paint (issue #36).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { allPages, DIST, distFileExists, fontHasChar, linkTags, loadPage, pageFontFaces, SITE_URL } from './site.mjs';

const YEAR_CACHE = 'public, max-age=31536000, immutable';

/** The Cache-Control value that vercel.json sets for a site path, or undefined. */
function vercelCacheControl(path) {
  const config = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
  let value;
  for (const rule of config.headers ?? []) {
    // Vercel sources are path patterns. '(.*)' is the only wildcard used here.
    const pattern = new RegExp('^' + rule.source.split('(.*)').map(escapeRegExp).join('.*') + '$');
    if (!pattern.test(path)) continue;
    const header = rule.headers.find((h) => h.key.toLowerCase() === 'cache-control');
    if (header) value = header.value; // a later matching rule wins
  }
  return value;
}

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

test('vercel.json caches every font file in the build for a year, as immutable', () => {
  const fonts = readdirSync(join(DIST, 'fonts'));
  assert.ok(fonts.length > 0, 'no font files in dist/fonts');
  for (const name of fonts) assert.equal(vercelCacheControl(`/fonts/${name}`), YEAR_CACHE, name);
});

test('vercel.json does not cache pages as immutable', () => {
  assert.notEqual(vercelCacheControl('/menu/'), YEAR_CACHE);
  assert.notEqual(vercelCacheControl('/'), YEAR_CACHE);
});

// A year-long immutable cache is safe only when a changed font gets a new
// address. So each font file name ends in the first 8 hex digits of the
// SHA-256 of its bytes: 'inter-normal-latin.0123abcd.woff2'.
test('every font file name carries the hash of its content', () => {
  const fonts = readdirSync(join(DIST, 'fonts'));
  assert.ok(fonts.length > 0, 'no font files in dist/fonts');
  for (const name of fonts) {
    const hash = createHash('sha256').update(readFileSync(join(DIST, 'fonts', name))).digest('hex').slice(0, 8);
    assert.match(name, /^[a-z0-9-]+\.[0-9a-f]{8}\.woff2$/, `font file without a content hash: ${name}`);
    assert.equal(name.split('.')[1], hash, `${name}: the content changed, so rename it to use ${hash}`);
  }
});

const PESO = '\u20B1';

/** Site paths of the fonts a page preloads. */
function preloadedFonts(html) {
  return linkTags(html)
    .filter((a) => a.rel === 'preload' && a.as === 'font')
    .map((a) => new URL(a.href, SITE_URL).pathname);
}

/**
 * The @font-face rule that draws a character for each family and style:
 * of the rules whose unicode-range covers it, the browser tries the last
 * one first (CSS Fonts 4, unicode-range).
 */
function facesFor(route, char) {
  const cp = char.codePointAt(0);
  const faces = new Map();
  for (const face of pageFontFaces(route)) {
    if (face.ranges.some(([first, last]) => cp >= first && cp <= last)) faces.set(`${face.family} ${face.style}`, face);
  }
  return faces;
}

const pesoPages = allPages().filter((route) => loadPage(route).text.includes(PESO));

test('the home and menu pages show prices in pesos', () => {
  assert.ok(pesoPages.includes('/'), `pages with ${PESO}: ${pesoPages.join(', ')}`);
  assert.ok(pesoPages.includes('/menu/'), `pages with ${PESO}: ${pesoPages.join(', ')}`);
});

for (const route of pesoPages) {
  test(`${route}: every font draws ${PESO} from a preloaded file that has the glyph`, () => {
    const preloaded = preloadedFonts(loadPage(route).html);
    const faces = facesFor(route, PESO);
    for (const family of ['Fraunces normal', 'Fraunces italic', 'Inter normal']) {
      const face = faces.get(family);
      assert.ok(face, `no ${family} face covers ${PESO}`);
      assert.ok(preloaded.includes(face.src), `${family} draws ${PESO} from ${face.src}, which is not preloaded`);
      assert.ok(fontHasChar(face.src, PESO), `${face.src} has no ${PESO} glyph`);
    }
  });
}

// A renamed font must not leave a preload behind that points at the old name.
for (const route of allPages()) {
  test(`${route}: every preloaded font exists in the build`, () => {
    const preloaded = preloadedFonts(loadPage(route).html);
    assert.ok(preloaded.length > 0, 'the page preloads no font');
    for (const path of preloaded) assert.ok(distFileExists(path), `preload of a missing font: ${path}`);
  });
}
