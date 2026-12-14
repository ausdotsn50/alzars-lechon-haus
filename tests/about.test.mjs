// The About page (issue #19): the owner's story, the crew, how the lechon
// is roasted, its own share image, and the links that lead to it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allPages, attrs, decodeEntities, distFileExists, loadPage, parsePage, SITE_URL, textOf } from './site.mjs';

/** The last <section> inside <main>, as its opening tag. */
function lastMainSection(html) {
  const main = html.match(/<main\b[\s\S]*?<\/main>/i)?.[0] ?? '';
  const opens = [...main.matchAll(/<section\b[^>]*>/gi)];
  return opens.at(-1)?.[0] ?? '';
}

test('/about/ exists and ends with the final call to action', () => {
  const page = loadPage('/about/');
  assert.match(lastMainSection(page.html), /\bclass="[^"]*\bfinal\b/);
  assert.ok(page.text.includes('Handa ka na?'), 'no final call to action heading');
});

test('About og:image is an absolute Vercel address to a file that exists, not the default image', () => {
  const { ogImage } = loadPage('/about/');
  assert.ok(ogImage, 'About has no og:image');
  assert.equal(new URL(ogImage).origin, SITE_URL);
  assert.ok(distFileExists(ogImage), `missing file for og:image ${ogImage}`);
  assert.notEqual(new URL(ogImage).pathname, '/og-default.jpg', 'About uses the default share image');
  assert.match(new URL(ogImage).pathname, /lechon-belly-rolls-on-cardboard/, 'About share image is not the belly rolls photo');
});

/** True when a link's href is the About page ('/about' or '/about/'). */
const toAbout = (l) => l.href === '/about' || l.href === '/about/';

for (const route of allPages()) {
  for (const part of ['header', 'footer']) {
    test(`${route}: the ${part} has an "About" link to /about`, () => {
      const aboutLinks = loadPage(route).linksIn(part).filter((l) => l.text === 'About');
      assert.ok(aboutLinks.length > 0, `no About link in the ${part}`);
      for (const l of aboutLinks) assert.ok(toAbout(l), `About link goes to ${l.href}`);
    });
  }
}

/**
 * The <section> of the About page whose heading (aria-labelledby) has the
 * given text, as HTML. Sections do not nest on this page.
 */
function sectionByHeading(html, heading) {
  for (const m of html.matchAll(/<section\b[^>]*>[\s\S]*?<\/section>/gi)) {
    const id = attrs(m[0].slice(0, m[0].indexOf('>') + 1))['aria-labelledby'];
    const h = id && m[0].match(new RegExp(`<h2\\b[^>]*\\bid="${id}"[^>]*>([\\s\\S]*?)</h2>`, 'i'));
    if (h && textOf(h[1]) === heading) return m[0];
  }
  return '';
}

test('Our story: the heading leads, the owner photo follows it, and the name signs after the story', () => {
  const story = sectionByHeading(loadPage('/about/').html, 'Our story');
  assert.ok(story, 'no "Our story" section');
  const heading = story.search(/<h2\b/i);
  const photo = story.search(/<img\b/i);
  assert.ok(photo > heading, 'the owner photo comes before the heading');
  const text = textOf(story);
  const lastParagraph = text.indexOf('a short closing line about the town');
  const name = text.indexOf("Owner's name");
  assert.ok(lastParagraph > 0, 'no story text');
  assert.ok(name > lastParagraph, "the owner's name is not after the story");
  assert.doesNotMatch(decodeEntities(story), /<h[1-6][^>]*>[^<]*Owner's name/i, "the owner's name is a heading, not a signature");
});

/* The two crew photos the owner has cleared (issue 8). The other two show
   faces and wait for the owner's consent; the site ships without them
   (user decision on issue 19, 2026-12-14). */
const CLEARED_CREW = [
  "Two of the Alzar's family wrapping a whole lechon in yellow paper and cardboard for delivery.",
  'The crew beside three freshly roasted rolls of lechon belly.',
];

test('The crew: with consent off, it shows the two cleared photos and nothing else', () => {
  const crew = sectionByHeading(loadPage('/about/').html, 'The crew');
  assert.ok(crew, 'no "The crew" section');
  const alts = parsePage(crew).images.map((i) => i.alt);
  assert.deepEqual(alts, CLEARED_CREW);
});

test('The crew: no consent placeholder or raw file name reaches the page', () => {
  const { html, text } = loadPage('/about/');
  assert.ok(!/waits for consent/i.test(text), 'a "Waits for consent" tile is on the page');
  assert.ok(!/photo to come/i.test(decodeEntities(html)), 'a placeholder tile label is on the page');
  assert.doesNotMatch(html, /HAS-FACE/i, 'a raw file name of a photo with faces is on the page');
  assert.doesNotMatch(text, /\.(jpe?g|png|webp)\b/i, 'a raw file name is in the page text');
});

/** Each <details> in some HTML: { attrs, summary (text), body (HTML) }. */
function detailsIn(html) {
  return [...html.matchAll(/<details\b[^>]*>[\s\S]*?<\/details>/gi)].map((m) => {
    const open = m[0].slice(0, m[0].indexOf('>') + 1);
    const summary = m[0].match(/<summary\b[^>]*>([\s\S]*?)<\/summary>/i)?.[1] ?? '';
    return { attrs: attrs(open), summary: textOf(summary), body: m[0] };
  });
}

test('How we roast: a numbered timeline of Prep, Roast, Ready and Pack, each step opening to its photo', () => {
  const roast = sectionByHeading(loadPage('/about/').html, 'How we roast');
  assert.ok(roast, 'no "How we roast" section');
  assert.match(roast, /<ol\b/i, 'the steps are not a numbered list');
  const steps = detailsIn(roast);
  assert.deepEqual(
    steps.map((s) => s.summary.split(' ')[0]),
    ['Prep', 'Roast', 'Ready', 'Pack'],
  );
  for (const s of steps) {
    assert.equal(parsePage(s.body).images.length, 1, `${s.summary}: no photo inside the step`);
  }
});

test('How we roast: several steps can stay open at the same time', () => {
  const steps = detailsIn(sectionByHeading(loadPage('/about/').html, 'How we roast'));
  assert.equal(steps.length, 4);
  // A shared `name` makes the browser close the other steps when one opens.
  for (const s of steps) assert.equal(s.attrs.name, undefined, `${s.summary} has name="${s.attrs.name}"`);
});

test('About sections run Our story (toasted), The crew (cream), How we roast (toasted)', () => {
  const { html } = loadPage('/about/');
  const grounds = ['Our story', 'The crew', 'How we roast'].map((h) => {
    const open = sectionByHeading(html, h).match(/^<section\b[^>]*>/i)?.[0] ?? '';
    return /\bband--sunken\b/.test(open) ? 'toasted' : 'cream';
  });
  assert.deepEqual(grounds, ['toasted', 'cream', 'toasted']);
});
