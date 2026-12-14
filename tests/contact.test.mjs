// The Contact page (issue #20): one large Messenger Link with the `order`
// Order Message, the GCash QR card behind the confirm tick (shown when no
// script runs), the ordering questions, the default share image, and the
// nav and footer links that lead to it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allPages, attrs, distFileExists, loadPage, orderMessage, pageCssRules, parsePage, textOf } from './site.mjs';

/** The last <section> inside <main>, as its opening tag. */
function lastMainSection(html) {
  const main = html.match(/<main\b[\s\S]*?<\/main>/i)?.[0] ?? '';
  const opens = [...main.matchAll(/<section\b[^>]*>/gi)];
  return opens.at(-1)?.[0] ?? '';
}

test('/contact/ exists and ends with the final call to action', () => {
  const page = loadPage('/contact/');
  assert.match(lastMainSection(page.html), /\bclass="[^"]*\bfinal\b/);
  assert.ok(page.text.includes('Handa ka na?'), 'no final call to action heading');
});

/** The page's own content: <main> up to the final call to action. */
function bodyBeforeFinal(html) {
  const main = html.match(/<main\b[\s\S]*?<\/main>/i)?.[0] ?? '';
  const at = main.search(/<section\b[^>]*\bclass="[^"]*\bfinal\b/i);
  return at >= 0 ? main.slice(0, at) : main;
}

/* The `order` Order Message (site data, issue #11). */
const ORDER =
  "Hi Alzar's Lechon Haus! I'd like to order lechon.\n\nDate: [date needed]\nHeadcount: [number of guests]\n\nWhat size would you suggest?";

test('the main Contact button carries the order Order Message', () => {
  const { html } = loadPage('/contact/');
  const [main] = parsePage(bodyBeforeFinal(html)).messengerLinks;
  assert.ok(main, 'no Messenger Link above the final call to action');
  assert.equal(main.text, 'Order via Messenger');
  assert.equal(orderMessage(main.href), ORDER);
  assert.equal(main.attrs.target, '_blank', 'desktop opens Messenger in a new tab');
});

/** A CSS length in px (1em = 1rem = 16px, the size the Contact page uses), or 0. */
function lengthPx(value, unit) {
  return Number(value) * (unit === 'px' ? 1 : 16);
}

/** The width a container query asks for, in px, or 0. */
function containerMinPx(prelude) {
  if (!prelude.startsWith('@container')) return 0;
  const m = prelude.match(/(?:min-width:\s*|width\s*>=\s*)([\d.]+)(px|r?em)/);
  return m ? lengthPx(m[1], m[2]) : 0;
}

const TWO_COLUMNS = /grid-template-columns:\s*1fr\s+1fr/;
const ROW = String.raw`^\.acts__row\b\S*`;

/* Issue #26: the Call and Facebook page buttons under the Messenger button
   match in size, each label on one line. Two one-line buttons side by side
   need a 431px row: two Call buttons, each 209.2px wide on one line with
   the phone number (measured in Chrome 2026-12-14), plus the 12px gap, make
   430.4px. Below that they stack. Only a container query counts: the row
   is narrower than the screen, so a screen-width query does not tell
   whether they fit. If the phone number or the button type changes,
   measure again. */
test('Contact Call and Facebook buttons stack until both fit on one line', () => {
  const rules = pageCssRules('/contact/');
  const columnRules = rules.filter(
    (r) => new RegExp(`${ROW}$`).test(r.selector) && /grid-template-columns/.test(r.decls),
  );
  for (const r of columnRules.filter((r) => r.at.length === 0)) {
    assert.doesNotMatch(r.decls, TWO_COLUMNS, 'two columns at every width');
  }
  const twoColumnRules = columnRules.filter((r) => TWO_COLUMNS.test(r.decls));
  assert.ok(twoColumnRules.length > 0, 'the buttons never sit side by side');

  // The query reads .acts, the block around the row, so .acts must be a
  // size container, and the query must not ask for more than its max-width.
  const acts = rules.filter((r) => /^\.acts(?![\w-])\S*$/.test(r.selector) && r.at.length === 0);
  assert.ok(
    acts.some((r) => /container-type:\s*(?:inline-size|size)\b/.test(r.decls)),
    'the Message us block is not a size container, so the query never matches',
  );
  const maxWidth = acts.map((r) => r.decls.match(/max-width:\s*([\d.]+)(px|r?em)/)).find(Boolean);
  assert.ok(maxWidth, 'the Message us block has no max-width');
  const maxPx = lengthPx(maxWidth[1], maxWidth[2]);

  for (const r of twoColumnRules) {
    const fromPx = Math.max(0, ...r.at.map(containerMinPx));
    assert.ok(fromPx >= 431, `two columns from a ${fromPx}px row, but the one-line buttons need 431px`);
    assert.ok(fromPx <= maxPx, `two columns from a ${fromPx}px row, but the row is at most ${maxPx}px`);
  }

  const buttonRules = rules.filter((r) => new RegExp(`${ROW}\\s+\\.btn\\b`).test(r.selector));
  assert.ok(
    buttonRules.some((r) => r.at.length === 0 && /white-space:\s*nowrap/.test(r.decls)),
    'the button labels can wrap',
  );
});

/* The owner's GCash QR (sent 2026-12-14). */
const QR = '/gcash-qr.png';
const VOID = new Set(['area', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);

/** Opening tags of the elements that enclose the given offset in the HTML. */
function ancestorsAt(html, offset) {
  const stack = [];
  const src = html.slice(0, offset).replace(/<!--[\s\S]*?-->/g, '');
  for (const m of src.matchAll(/<(\/?)([a-z][\w-]*)\b[^>]*>/gi)) {
    const name = m[2].toLowerCase();
    if (m[1]) {
      const at = stack.findLastIndex((t) => t.name === name);
      if (at >= 0) stack.length = at;
    } else if (!VOID.has(name) && !m[0].endsWith('/>')) {
      stack.push({ name, tag: m[0] });
    }
  }
  return stack;
}

test('the GCash QR card is in the built HTML, so it shows without script', () => {
  const { html } = loadPage('/contact/');
  const at = html.search(new RegExp(`<img\\b[^>]*\\bsrc="${QR}"`));
  assert.ok(at >= 0, 'no QR image in the page');
  assert.ok(distFileExists(QR), `missing file ${QR}`);
  for (const { name, tag } of ancestorsAt(html, at)) {
    assert.notEqual(name, 'noscript', 'the QR card shows only in <noscript>');
    assert.ok(!('hidden' in attrs(tag)), `the QR card is inside a hidden element: ${tag}`);
  }
  const img = attrs(html.slice(at, html.indexOf('>', at) + 1));
  assert.match(img.alt, /GCash QR code/);
});

test('the QR card has the masked account name, "Open full size" and "Save QR"', () => {
  const { links, text } = loadPage('/contact/');
  assert.ok(text.includes('AN***A DE***E A.'), 'no masked account name');
  const open = links.find((l) => l.text === 'Open full size');
  const save = links.find((l) => l.text === 'Save QR');
  assert.equal(open?.href, QR);
  assert.equal(save?.href, QR);
  assert.ok('download' in save.attrs, '"Save QR" does not download the file');
});

test('the confirm tick and the GCash notes are on the page', () => {
  const { text } = loadPage('/contact/');
  for (const s of [
    'Please wait for us to confirm your order and date in Messenger before sending any payment.',
    "Alzar's confirmed my order and date in Messenger",
    'Transfer fees may apply',
    'choose Scan QR and pick it from your gallery',
  ]) {
    assert.ok(text.includes(s), `missing: ${s}`);
  }
});

test('Contact og:image is the default /og-default.jpg on the Vercel address', () => {
  const { ogImage } = loadPage('/contact/');
  assert.equal(ogImage, 'https://alzars-lechon-haus.vercel.app/og-default.jpg');
  assert.ok(distFileExists(ogImage), `missing file for og:image ${ogImage}`);
});

/** True when a link's href is the Contact page ('/contact' or '/contact/'). */
const toContact = (l) => l.href === '/contact' || l.href === '/contact/';

for (const route of allPages()) {
  for (const part of ['header', 'footer']) {
    test(`${route}: the ${part} has a "Contact" link to /contact`, () => {
      const contactLinks = loadPage(route).linksIn(part).filter((l) => l.text === 'Contact');
      assert.ok(contactLinks.length > 0, `no Contact link in the ${part}`);
      for (const l of contactLinks) assert.ok(toContact(l), `Contact link goes to ${l.href}`);
    });
  }
}

/* The ordering questions, approved on issue #9 (faq.json ids lead-time,
   delivery-area, payment). */
const ORDERING_QUESTIONS = ['How far in advance should I order?', 'Do you deliver?', 'How do I pay?'];

test('Contact answers the ordering questions, every answer open with no control', () => {
  const { html, text } = loadPage('/contact/');
  for (const q of ORDERING_QUESTIONS) assert.ok(text.includes(q), `missing question: ${q}`);
  const body = bodyBeforeFinal(html);
  assert.doesNotMatch(body, /<details\b/i, 'an answer sits behind a control');
});

/* Below the banner, headings take two sizes (DESIGN.md, "Type"). The open
   questions are rows of the same FAQ list as the Menu accordion, whose
   questions are not headings either, so none of them is a heading at a
   third size. */
test('Contact ordering questions are FAQ rows, not headings', () => {
  const { html } = loadPage('/contact/');
  const headings = [...html.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)].map((m) => textOf(m[2]));
  for (const q of ORDERING_QUESTIONS) assert.ok(!headings.includes(q), `question is a heading: ${q}`);
});

/* Blocked until the owner answers them (faq.json, issue #14): deposit,
   cancellation, pickup, chopped, operating-days. */
const BLOCKED_QUESTIONS = [
  'Do you need a downpayment?',
  'Can I cancel or move my date?',
  'Can I pick it up instead?',
  'Is it delivered chopped or whole?',
  'Which days do you roast?',
];

test('no blocked FAQ entry and no deposit policy is on the Contact page', () => {
  const { text } = loadPage('/contact/');
  for (const q of BLOCKED_QUESTIONS) assert.ok(!text.includes(q), `blocked question on the page: ${q}`);
  assert.ok(!/downpayment/i.test(text), 'the draft deposit policy is on the page');
});
