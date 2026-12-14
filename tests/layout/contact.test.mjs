// The Contact page's Call and Facebook page buttons (issue #26): from 320px
// to 1024px they have the same height and width, and each label is on one
// line (DESIGN.md: buttons in one row have the same size). Wider than that,
// the Message us block has reached its full width. The row changes with
// a container query, not a window width, so the check steps 1px at a time.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MIN_WIDTH, openTab, report } from './browser.mjs';

const MAX_PX = 1024;

/** In the page: the size and label lines of each button in the row under the Messenger button. */
function buttons() {
  return [...document.querySelectorAll('.acts__row .btn')].map((b) => {
    const r = b.getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(b);
    const tops = new Set([...range.getClientRects()].filter((l) => l.width > 0).map((l) => Math.round(l.top)));
    return { text: b.textContent.trim().replace(/\s+/g, ' '), w: r.width, h: r.height, lines: tops.size };
  });
}

test(`Contact Call and Facebook buttons match in size, each on one line, from ${MIN_WIDTH}px to ${MAX_PX}px`, async () => {
  const found = new Map();
  const tab = await openTab();
  try {
    await tab.load('/contact/');
    for (let w = MIN_WIDTH; w <= MAX_PX; w++) {
      await tab.setWidth(w);
      const list = await tab.run(buttons);
      const bad = [];
      if (list.length !== 2) bad.push({ key: 'count', message: `${list.length} buttons in the row, not 2` });
      const [a, b] = list;
      const px = (n) => `${Math.round(n * 100) / 100}px`;
      if (a && b && Math.abs(a.w - b.w) > 0.5) bad.push({ key: 'width', message: `"${a.text}" is ${px(a.w)} wide, "${b.text}" ${px(b.w)}` });
      if (a && b && Math.abs(a.h - b.h) > 0.5) bad.push({ key: 'height', message: `"${a.text}" is ${px(a.h)} tall, "${b.text}" ${px(b.h)}` });
      for (const btn of list) {
        if (btn.lines !== 1) bad.push({ key: `lines ${btn.text}`, message: `"${btn.text}" is on ${btn.lines} lines` });
      }
      if (bad.length) found.set(w, bad);
    }
  } finally {
    await tab.close();
  }
  const lines = report('/contact/', found);
  assert.equal(lines.length, 0, '\n' + lines.join('\n'));
});
