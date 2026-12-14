// The Menu page (issue #17): every size and price, a Messenger Link per
// size, the food FAQ, its own share image, and the links that lead to it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allPages, distFileExists, loadPage, orderMessage, parsePage, SITE_URL } from './site.mjs';

/** The last <section> inside <main>, as its opening tag. */
function lastMainSection(html) {
  const main = html.match(/<main\b[\s\S]*?<\/main>/i)?.[0] ?? '';
  const opens = [...main.matchAll(/<section\b[^>]*>/gi)];
  return opens.at(-1)?.[0] ?? '';
}

/* Every size on the price list (the menu agreed with the owner, issue #7). */
const SIZES = [
  ['Whole Lechon', '20 kg'],
  ['Whole Lechon', '25 kg'],
  ['Whole Lechon', '30 kg'],
  ['Whole Lechon', '35 kg'],
  ['Whole Lechon', '40 kg'],
  ['Lechon Belly', '3 kg'],
  ['Lechon Belly', '4 kg'],
  ['Lechon Belly', '5 kg'],
];

test('Menu has one Messenger Link per size, whose Order Message names that product and size', () => {
  const { messengerLinks } = loadPage('/menu/');
  const messages = messengerLinks.map((l) => orderMessage(l.href) ?? '');
  for (const [name, size] of SIZES) {
    const named = messages.filter((m) => m.includes(`${name}, ${size} `));
    assert.equal(named.length, 1, `${name}, ${size}: ${named.length} Messenger Links`);
  }
});

test('each size Messenger Link has a label that makes sense without the Order Message', () => {
  const { messengerLinks } = loadPage('/menu/');
  for (const [name, size] of SIZES) {
    const link = messengerLinks.find((l) => orderMessage(l.href)?.includes(`${name}, ${size} `));
    assert.ok(link, `no link for ${name}, ${size}`);
    assert.match(link.text, /^Order\b/, `label: ${link.text}`);
    assert.ok(link.text.toLowerCase().includes(size), `label does not name the size: ${link.text}`);
    assert.ok(link.text.toLowerCase().includes(name.toLowerCase()), `label does not name the product: ${link.text}`);
  }
});

test('/menu/ exists and ends with the final call to action', () => {
  const page = loadPage('/menu/');
  assert.match(lastMainSection(page.html), /\bclass="[^"]*\bfinal\b/);
  assert.ok(page.text.includes('Handa ka na?'), 'no final call to action heading');
});

/* The `sizing` Order Message (site data, issue #11). */
const SIZING = "Hi Alzar's Lechon Haus! I'm not sure what size I need. Can you help me work it out?";

test('the "Not sure what size?" row carries the sizing Order Message', () => {
  const { html } = loadPage('/menu/');
  const at = html.indexOf('Not sure what size?');
  assert.ok(at >= 0, 'no "Not sure what size?" row');
  const row = html.slice(at, html.indexOf('</a>', at) + 4);
  const [link] = parsePage(row).messengerLinks;
  assert.ok(link, 'the row has no Messenger Link');
  assert.equal(link.text, 'Ask us on Messenger');
  assert.equal(orderMessage(link.href), SIZING);
});

test('Menu answers the food questions: sizing, weight basis, what is included', () => {
  const { text } = loadPage('/menu/');
  for (const q of [
    'What size do I need?',
    'Why is belly priced by raw weight and whole lechon by live weight?',
    'What comes with a whole lechon order?',
  ]) {
    assert.ok(text.includes(q), `missing question: ${q}`);
  }
});

test('Menu og:image is an absolute Vercel address to a file that exists, not the default image', () => {
  const { ogImage } = loadPage('/menu/');
  assert.ok(ogImage, 'Menu has no og:image');
  assert.equal(new URL(ogImage).origin, SITE_URL);
  assert.ok(distFileExists(ogImage), `missing file for og:image ${ogImage}`);
  assert.notEqual(new URL(ogImage).pathname, '/og-default.jpg', 'Menu uses the default share image');
  assert.match(new URL(ogImage).pathname, /lechon-pit-roasting/, 'Menu share image is not the roasting-pit photo');
});

/** True when a link's href is the Menu page ('/menu' or '/menu/'). */
const toMenu = (l) => l.href === '/menu' || l.href === '/menu/';

for (const route of allPages()) {
  for (const part of ['header', 'footer']) {
    test(`${route}: the ${part} has a "Menu" link to /menu`, () => {
      const menuLinks = loadPage(route).linksIn(part).filter((l) => l.text === 'Menu');
      assert.ok(menuLinks.length > 0, `no Menu link in the ${part}`);
      for (const l of menuLinks) assert.ok(toMenu(l), `Menu link goes to ${l.href}`);
    });
  }
}

for (const label of ['See all prices', 'Full price list']) {
  test(`home page: "${label}" links to /menu`, () => {
    const links = loadPage('/').links.filter((l) => l.text.startsWith(label));
    assert.ok(links.length > 0, `no "${label}" link on the home page`);
    for (const l of links) assert.ok(toMenu(l), `"${label}" goes to ${l.href}`);
  });
}
