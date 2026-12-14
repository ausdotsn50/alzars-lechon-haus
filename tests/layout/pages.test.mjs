// General layout rules for every page at every width (issue #32). Each page
// loads once, with every <details> open, and the window then steps from
// 320px to 1440px. At each width the page must follow four rules:
//
// 1. The page never scrolls sideways.
// 2. No text spills out of its box. The text must also fit when it is 2px
//    wider, so that small text-width differences between Chrome and Safari
//    do not spill it. For text that cannot wrap (white-space: nowrap), the
//    whole line is 2px wider. For text that wraps, its longest word is,
//    because a word cannot wrap. A box that grows with its text passes. A
//    chip in a grid column does not grow.
// 3. Every link and button is at least 44px tall (--tap-min, DESIGN.md).
//    So is the label of a radio button or a check box, which is the part a
//    visitor taps.
// 4. Nothing hides under the header at the top of the page. On phones, the
//    page ends above the order bar (DESIGN.md, issue #40).
import { describe, test } from 'node:test';
import { assertNoFailures, PAGES, widths, withTab } from './browser.mjs';

const TAP_MIN_PX = 44;
const SPARE_PX = 2;

/** The rules, by the key that measure() files each failure under, with their test names. */
const RULES = {
  sideways: 'never scrolls sideways',
  spills: `no text spills out of its box, and text ${SPARE_PX}px wider still fits`,
  taps: `every link and button is at least ${TAP_MIN_PX}px tall`,
  covered: 'nothing hides under the header or the order bar',
};

/* Below 56em the home size picker shows one card at a time. A second pass
   picks the lechon belly card, so its chips are measured too. */
const STATES = {
  '/': [null, () => { document.getElementById('pick-lechon-belly').click(); }],
};

/** In the page: open every <details>, and list the width breakpoints of its CSS in px. */
function prepare() {
  for (const d of document.querySelectorAll('details')) d.open = true;
  const out = new Set();
  const walk = (rules) => {
    for (const rule of rules) {
      if (rule instanceof CSSMediaRule) {
        const text = rule.conditionText;
        for (const m of text.matchAll(/(?:min-width|max-width|width\s*[<>]=?)\s*:?\s*([\d.]+)(px|r?em)/g)) {
          const px = Number(m[1]) * (m[2] === 'px' ? 1 : 16);
          for (const w of [Math.floor(px) - 1, Math.floor(px), Math.ceil(px), Math.ceil(px) + 1]) out.add(w);
        }
      }
      if (rule.cssRules) walk(rule.cssRules);
    }
  };
  for (const sheet of document.styleSheets) walk(sheet.cssRules);
  return [...out];
}

/** In the page: measure the four rules at the current width. */
async function measure(rules, spare, tapMin) {
  const clippedCache = new Map();
  // Text for screen readers only (.visually-hidden) sits in a clipped box.
  const clipped = (el) => {
    if (!el || el === document.body) return false;
    if (!clippedCache.has(el)) {
      const cs = getComputedStyle(el);
      clippedCache.set(el, (cs.clip !== 'auto' && cs.position === 'absolute') || clipped(el.parentElement));
    }
    return clippedCache.get(el);
  };
  const shown = (el) => el.checkVisibility({ visibilityProperty: true, contentVisibilityAuto: true }) && !clipped(el);
  const ownText = (el) => {
    const parts = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (n.data.trim() && !clipped(n.parentElement)) parts.push(n.data);
    }
    const t = parts.join(' ').replace(/\s+/g, ' ').trim();
    return t.length > 40 ? t.slice(0, 39) + '…' : t;
  };
  const name = (el) => {
    const cls = [...el.classList].filter((c) => !c.startsWith('astro-')).slice(0, 2);
    const id = cls.length ? '.' + cls.join('.') : el.tagName.toLowerCase();
    const text = ownText(el) || el.getAttribute('aria-label') || '';
    return text ? `${id} "${text}"` : id;
  };
  const px = (n) => `${Math.round(n * 100) / 100}px`;
  const out = Object.fromEntries(rules.map((rule) => [rule, []]));

  // 1. Sideways scroll.
  const docW = document.documentElement.scrollWidth;
  if (docW > innerWidth) {
    out.sideways.push({ key: 'sideways', message: `the page is ${docW}px wide in a ${innerWidth}px window` });
  }

  // 2. Text spills. Each text node belongs to its nearest box that is not
  // inline: the box its lines sit in.
  const boxes = new Map();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const parent = n.parentElement;
    if (!n.data.trim() || !parent || parent.closest('svg, script, style, noscript, template')) continue;
    let box = parent;
    while (box !== document.body && /^(inline|contents)$/.test(getComputedStyle(box).display)) box = box.parentElement;
    if (!boxes.has(box)) boxes.set(box, []);
    boxes.get(box).push(n);
  }
  const textRects = (nodes) =>
    nodes
      .filter((n) => !clipped(n.parentElement))
      .flatMap((n) => {
        const range = document.createRange();
        range.selectNodeContents(n);
        return [...range.getClientRects()];
      })
      .filter((r) => r.width > 0);
  // The text's left and right ends, and the box's inner edges (inside its border).
  const fit = (box, nodes) => {
    const rects = textRects(nodes);
    if (!rects.length) return null;
    const cs = getComputedStyle(box);
    const r = box.getBoundingClientRect();
    const left = r.left + parseFloat(cs.borderLeftWidth);
    const right = r.right - parseFloat(cs.borderRightWidth);
    const textLeft = Math.min(...rects.map((t) => t.left));
    const textRight = Math.max(...rects.map((t) => t.right));
    return {
      textW: textRight - textLeft,
      inner: right - left,
      spills: textLeft < left - 0.5 || textRight > right + 0.5,
    };
  };
  for (const [box, nodes] of boxes) {
    if (!shown(box)) continue;
    const now = fit(box, nodes);
    if (!now) continue;
    const cs = getComputedStyle(box);
    const oneLine = cs.textWrapMode === 'nowrap' || /^(nowrap|pre)$/.test(cs.whiteSpace);
    let tight = false;
    if (!now.spills && now.textW + spare > now.inner) {
      // Text that is a little wider in another browser: widen it by the
      // spare px with letter spacing. A box that grows with its text still
      // holds it. A box whose width is set from outside, such as a grid
      // column, does not. Wrapping text widens its longest word by the
      // spare px, and its lines wrap again.
      const words = nodes.flatMap((t) => t.data.split(/\s+/));
      const chars = oneLine ? words.join('').length : Math.max(...words.map((w) => w.length));
      const own = box.style.letterSpacing;
      const base = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
      box.style.letterSpacing = `calc(${base} + ${spare / Math.max(chars, 1)}px)`;
      tight = fit(box, nodes).spills;
      box.style.letterSpacing = own;
    }
    if (now.spills || tight) {
      const need = tight ? `, and text ${spare}px wider would spill` : '';
      out.spills.push({
        key: `spill ${name(box)}`,
        message: `${name(box)} text is ${px(now.textW)} wide in a ${px(now.inner)} box${need}`,
      });
    }
  }

  // 3. Tap targets. An inline link that runs over two lines is two boxes:
  // each must be tall enough.
  const taps = [...document.querySelectorAll('a[href], button, summary, label')].filter(
    (el) => el.tagName !== 'LABEL' || ['radio', 'checkbox'].includes(el.control?.type),
  );
  for (const el of taps) {
    if (!shown(el)) continue;
    const inline = getComputedStyle(el).display === 'inline';
    const heights = inline ? [...el.getClientRects()].map((r) => r.height) : [el.getBoundingClientRect().height];
    const h = Math.min(...heights);
    if (heights.length && h < tapMin - 0.02) {
      out.taps.push({ key: `tap ${name(el)}`, message: `${name(el)} is ${px(h)} tall, below ${tapMin}px` });
    }
  }

  // 4. The header and the order bar.
  const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  scrollTo(0, 0);
  await frames();
  const header = document.querySelector('.siteheader');
  const main = document.querySelector('main');
  if (header && shown(header)) {
    const hb = header.getBoundingClientRect().bottom;
    const mt = main.getBoundingClientRect().top;
    if (mt < hb - 0.5) out.covered.push({ key: 'header', message: `the header covers the top ${px(hb - mt)} of <main>` });
  }
  const bar = document.querySelector('.orderbar');
  if (bar && shown(bar)) {
    scrollTo(0, document.documentElement.scrollHeight);
    await frames();
    const barTop = bar.getBoundingClientRect().top;
    const content = [...document.body.children].filter(
      (el) => el !== bar && shown(el) && !/^(fixed|sticky)$/.test(getComputedStyle(el).position) && !el.matches('script, style'),
    );
    const last = content.reduce((a, b) => (b.getBoundingClientRect().bottom > a.getBoundingClientRect().bottom ? b : a));
    const bottom = last.getBoundingClientRect().bottom;
    if (bottom > barTop + 0.5) {
      out.covered.push({ key: 'orderbar', message: `the order bar covers the last ${px(bottom - barTop)} of ${name(last).split(' ')[0]}` });
    }
    scrollTo(0, 0);
    await frames();
  }
  return out;
}

/**
 * Measure a page at every width. Returns each rule's failures as a map
 * from width to [{ key, message }], in width order. The tab closes before
 * it returns, also when a step throws.
 */
async function sweep(route) {
  const rules = Object.keys(RULES);
  const found = Object.fromEntries(rules.map((rule) => [rule, new Map()]));
  await withTab(async (tab) => {
    for (const state of STATES[route] ?? [null]) {
      await tab.load(route);
      if (state) await tab.run(state);
      const extra = await tab.run(prepare);
      for (const w of widths(extra)) {
        await tab.setWidth(w);
        const result = await tab.run(measure, rules, SPARE_PX, TAP_MIN_PX);
        for (const rule of rules) {
          if (result[rule].length) found[rule].set(w, [...(found[rule].get(w) ?? []), ...result[rule]]);
        }
      }
    }
  });
  for (const rule of rules) found[rule] = new Map([...found[rule]].sort(([a], [b]) => a - b));
  return found;
}

for (const route of PAGES) {
  // The four rules share one sweep, which runs at the first test that
  // needs it. A test the name pattern skips does not start it.
  let swept;
  describe(route, () => {
    for (const [rule, title] of Object.entries(RULES)) {
      test(title, async () => {
        swept ??= sweep(route);
        assertNoFailures(route, (await swept)[rule]);
      });
    }
  });
}
