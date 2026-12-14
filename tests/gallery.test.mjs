// The Gallery page (issue #18): one grid of the photos and clips, filter
// chips, a full-screen viewer, its own share image, and the links to it.
// The viewer's behaviour (buttons, arrow keys, swipe, filtered stepping)
// runs only in a browser, so it is checked by hand in headless Chrome.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allPages, attrs, distFileExists, loadPage, SITE_URL } from './site.mjs';

/** The last <section> inside <main>, as its opening tag. */
function lastMainSection(html) {
  const main = html.match(/<main\b[\s\S]*?<\/main>/i)?.[0] ?? '';
  const opens = [...main.matchAll(/<section\b[^>]*>/gi)];
  return opens.at(-1)?.[0] ?? '';
}

test('/gallery/ exists and ends with the final call to action', () => {
  const page = loadPage('/gallery/');
  assert.match(lastMainSection(page.html), /\bclass="[^"]*\bfinal\b/);
  assert.ok(page.text.includes('Handa ka na?'), 'no final call to action heading');
});

/** Every gallery tile (a link the viewer opens), as its attributes. */
function tiles() {
  const { html } = loadPage('/gallery/');
  return [...html.matchAll(/<a\b[^>]*\bdata-lb\b[^>]*>/gi)].map((m) => attrs(m[0]));
}

test('the grid has 17 photos and 6 clips', () => {
  const kinds = tiles().map((t) => t['data-kind']);
  assert.equal(kinds.filter((k) => k === 'photo').length, 17, 'photos');
  assert.equal(kinds.filter((k) => k === 'clip').length, 6, 'clips');
  assert.equal(kinds.length, 23, 'tiles');
});

test('each clip file and its poster exist in the build output', () => {
  const clips = tiles().filter((t) => t['data-kind'] === 'clip');
  assert.ok(clips.length > 0, 'no clips');
  for (const c of clips) {
    assert.match(c.href, /\.mp4$/, `clip href ${c.href}`);
    assert.ok(distFileExists(c.href), `missing clip ${c.href}`);
    assert.ok(c['data-poster'], `clip ${c.href} has no poster`);
    assert.ok(distFileExists(c['data-poster']), `missing poster ${c['data-poster']}`);
  }
});

test('each photo tile opens a full-size file that exists', () => {
  for (const t of tiles().filter((t) => t['data-kind'] === 'photo')) {
    assert.ok(distFileExists(t.href), `missing photo ${t.href}`);
  }
});

test('no clip loads before it is played', () => {
  const { html } = loadPage('/gallery/');
  const body = html.replace(/<script[\s\S]*?<\/script>/gi, '');
  // A <video> or <source> in the page would let the browser fetch the clip.
  for (const m of body.matchAll(/<(video|source|audio)\b[^>]*>/gi)) {
    const a = attrs(m[0]);
    assert.equal(a.preload, 'none', `${m[0]} does not have preload="none"`);
    assert.ok(!('autoplay' in a), `${m[0]} plays by itself`);
  }
  // Nothing preloads a clip, and no element loads one as its source.
  for (const m of body.matchAll(/<(link|img|iframe|embed|object)\b[^>]*>/gi)) {
    const a = attrs(m[0]);
    for (const key of ['href', 'src', 'srcset', 'data']) {
      if (m[1].toLowerCase() === 'link' || key !== 'href') {
        assert.doesNotMatch(a[key] ?? '', /\.(mp4|webm|mov)\b/i, `${m[0]} loads a clip`);
      }
    }
  }
});

test('Gallery og:image is an absolute Vercel address to a file that exists, not the default image', () => {
  const { ogImage } = loadPage('/gallery/');
  assert.ok(ogImage, 'Gallery has no og:image');
  assert.equal(new URL(ogImage).origin, SITE_URL);
  assert.ok(distFileExists(ogImage), `missing file for og:image ${ogImage}`);
  assert.notEqual(new URL(ogImage).pathname, '/og-default.jpg', 'Gallery uses the default share image');
  assert.match(new URL(ogImage).pathname, /whole-lechon-on-table/, 'Gallery share image is not the whole lechon on the table');
});

/** True when a link's href is the Gallery page ('/gallery' or '/gallery/'). */
const toGallery = (l) => l.href === '/gallery' || l.href === '/gallery/';

for (const route of allPages()) {
  for (const part of ['header', 'footer']) {
    test(`${route}: the ${part} has a "Gallery" link to /gallery, right after Menu`, () => {
      const links = loadPage(route).linksIn(part);
      const gallery = links.filter((l) => l.text === 'Gallery');
      assert.ok(gallery.length > 0, `no Gallery link in the ${part}`);
      for (const l of gallery) assert.ok(toGallery(l), `Gallery link goes to ${l.href}`);
      const labels = links.map((l) => l.text);
      assert.equal(labels[labels.indexOf('Menu') + 1], 'Gallery', `${part} order: ${labels.join(', ')}`);
    });
  }
}

test('home page: "More photos" links to /gallery', () => {
  const links = loadPage('/').links.filter((l) => l.text === 'More photos');
  assert.ok(links.length > 0, 'no "More photos" link on the home page');
  for (const l of links) assert.ok(toGallery(l), `"More photos" goes to ${l.href}`);
});

test('filter chips name each dish with its count, All chosen first', () => {
  const { html } = loadPage('/gallery/');
  const chips = [...html.matchAll(/<button\b[^>]*\bdata-filter\b[^>]*>([\s\S]*?)<\/button>/gi)].map((m) => ({
    a: attrs(m[0].slice(0, m[0].indexOf('>') + 1)),
    text: m[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
  }));
  assert.deepEqual(
    chips.map((c) => c.text),
    ['All (23)', 'Whole lechon (9)', 'Lechon belly (5)', 'Dinuguan (3)', 'Packed for delivery (6)']
  );
  assert.deepEqual(chips.map((c) => c.a['aria-pressed']), ['true', 'false', 'false', 'false', 'false']);
});
