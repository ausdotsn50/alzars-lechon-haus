// Home page size picker (issue #42): the size chips stay in one row at every
// width, each at least 44px tall, with its label inside. Where the row is
// tight, the card and the row use less padding, and the chips keep their
// 44px height and their "kg".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadPage, pageCssRules } from './site.mjs';

/* The widest whole lechon label, "25 kg" in semibold Inter at 15px
   (--text-sm), is 41.03px wide (measured in Chrome 2026-12-14). A label
   fits when its chip has 2px to spare inside the border, so that small
   text-width differences between browsers do not spill it. If the chip
   type changes, measure again. */
const LABEL_PX = 41.03;
const LABEL_FONT_PX = 15;

/* Smaller chip text comes from the type scale, never below --text-xs
   (DESIGN.md, issue #42). */
const SMALLEST_FONT = 'var(--text-xs)';
const SPARE_PX = 2;
const CHIP_BORDER_PX = 1;
const WHOLE_LECHON_SIZES = 5;

/* With the normal card padding and gaps, the chips fit from 340px. From
   there up, the picker looks as it did before issue #42. */
const FITS_FROM_PX = 340;

const ROOT_PX = 16;

/** The size chip labels of one product card on the home page. */
function chipLabels(html, product) {
  const card = html.match(new RegExp(`<article\\b[^>]*data-product="${product}"[\\s\\S]*?</article>`))?.[0] ?? '';
  return [...card.matchAll(/<label\b[^>]*\bclass="[^"]*\bsizes__btn\b[^"]*"[^>]*>([^<]*)/g)].map((m) => m[1].trim());
}

test('the whole lechon picker has 5 size chips, each with "kg"', () => {
  const labels = chipLabels(loadPage('/').html, 'whole-lechon');
  assert.equal(labels.length, WHOLE_LECHON_SIZES);
  for (const label of labels) assert.match(label, /^\d+ kg$/);
});

/**
 * True when an at-rule holds on a screen of the given width. A media query
 * list holds when one of its queries holds, and a query holds when all its
 * width features hold. Any other media feature throws, because the width
 * alone cannot say whether it holds: measure that case in a browser (#32).
 */
function atRuleHolds(prelude, widthPx) {
  if (prelude.startsWith('@supports')) return true;
  if (!prelude.startsWith('@media')) throw new Error(`cannot judge "${prelude}" from the width`);
  return prelude
    .slice('@media'.length)
    .split(',')
    .some((query) => {
      const rest = query.replace(/\([^()]*\)|\b(?:only|screen|all|and)\b/g, '').trim();
      if (rest) throw new Error(`cannot judge "${prelude}" from the width`);
      return [...query.matchAll(/\(([^()]*)\)/g)].every(([, feature]) => {
        const f = feature.replace(/\s+/g, '');
        const m = f.match(/^(?:(min-width|max-width):|width(<=|>=|<|>))([\d.]+)(px|r?em)$/);
        if (!m) throw new Error(`cannot judge "${prelude}" from the width`);
        const px = Number(m[3]) * (m[4] === 'px' ? 1 : ROOT_PX);
        const op = m[1] === 'min-width' ? '>=' : m[1] === 'max-width' ? '<=' : m[2];
        return { '<=': widthPx <= px, '>=': widthPx >= px, '<': widthPx < px, '>': widthPx > px }[op];
      });
    });
}

/** The site's tokens (custom properties on :root) for a plain visit. */
function tokens(rules) {
  const out = {};
  for (const r of rules.filter((r) => r.selector === ':root' && r.at.length === 0)) {
    for (const [, name, value] of r.decls.matchAll(/(--[\w-]+):([^;]+)/g)) out[name] = value.trim();
  }
  return out;
}

/** A CSS length in px at the viewport width: px, rem, vw, var() and clamp(). */
function lengthPx(value, widthPx, vars) {
  const v = value.trim();
  const ref = v.match(/^var\((--[\w-]+)(?:,(.*))?\)$/);
  if (ref) return lengthPx(vars[ref[1]] ?? ref[2], widthPx, vars);
  const clamp = v.match(/^clamp\(([^,]+),([^,]+),([^,]+)\)$/);
  if (clamp) {
    const [lo, mid, hi] = clamp.slice(1).map((x) => lengthPx(x, widthPx, vars));
    return Math.min(Math.max(mid, lo), hi);
  }
  const m = v.match(/^(-?[\d.]+)(px|rem|vw)?$/);
  if (!m) throw new Error(`cannot read the length "${value}"`);
  const n = Number(m[1]);
  return m[2] === 'vw' ? (n * widthPx) / 100 : m[2] === 'px' || !m[2] ? n : n * ROOT_PX;
}

/**
 * The rules that style the class itself: each selector whose last part is
 * the class (Astro adds its scope attribute), such as `.pcard` or
 * `.picker .pcard`. A part with a pseudo-class, such as `:hover`, is a state
 * and does not count. Each rule carries the specificity of its matching
 * selector as `weight`.
 */
function ownRules(rules, cls) {
  const own = new RegExp(`(?:^|[\\s>+~])\\.${cls}(\\[[\\w-]+\\])*$`);
  return rules.flatMap((r) => {
    const matching = r.selector.split(',').map((s) => s.trim()).filter((s) => own.test(s));
    return matching.length ? [{ ...r, weight: Math.max(...matching.map(specificity)) }] : [];
  });
}

/** A selector's specificity as one number: ids, then classes, attributes and pseudo-classes, then types. */
function specificity(selector) {
  const count = (re, text = selector) => (text.match(re) ?? []).length;
  const types = count(/(?:^|[\s>+~])[a-z][\w-]*/gi, selector.replace(/\[[^\]]*\]|\([^)]*\)/g, ''));
  return count(/#[\w-]+/g) * 1e6 + count(/\.[\w-]+|\[[^\]]*\]|:(?!:)[\w-]+/g) * 1e3 + types;
}

/** The declarations of a rule as [property, value] pairs. */
function declarations(decls) {
  return [...decls.matchAll(/(?:^|;)\s*([\w-]+)\s*:([^;]+)/g)].map(([, prop, value]) => [prop, value.trim()]);
}

/** The parts of a declaration value, split on spaces outside parentheses. */
function valueParts(value) {
  const out = [];
  let depth = 0;
  let cur = '';
  for (const ch of value.trim()) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (/\s/.test(ch) && depth === 0) {
      if (cur) out.push(cur);
      cur = '';
    } else cur += ch;
  }
  if (cur) out.push(cur);
  return out;
}

/**
 * The value of each property a class gets at a viewport width, from the
 * rules that style the class itself. As in the browser, the rule with the
 * higher specificity wins, and between equal ones the later rule wins.
 */
function propsAt(rules, cls, widthPx) {
  const out = {};
  const applied = ownRules(rules, cls).filter((r) => r.at.every((at) => atRuleHolds(at, widthPx)));
  for (const r of applied.sort((a, b) => a.weight - b.weight)) {
    for (const [prop, value] of declarations(r.decls)) {
      const parts = valueParts(value);
      if (prop === 'padding') {
        const [top, right = top, , left = right] = parts;
        Object.assign(out, { 'padding-left': left, 'padding-right': right });
      } else if (prop === 'padding-inline') {
        const [start, end = start] = parts;
        Object.assign(out, { 'padding-left': start, 'padding-right': end });
      } else if (prop === 'gap') {
        out['column-gap'] = parts[1] ?? parts[0];
      } else out[prop] = value;
    }
  }
  return out;
}

/**
 * How the whole lechon chips lay out at a viewport width, from the built
 * CSS: the card sits in .picker__grid inside the .wrap section, and the
 * chips share the row after the card's and its body's side padding.
 */
function chipsAt(rules, widthPx) {
  const vars = tokens(rules);
  const px = (v) => lengthPx(v ?? '0', widthPx, vars);
  const side = (p) => px(p['padding-left']) + px(p['padding-right']);
  const wrap = propsAt(rules, 'wrap', widthPx);
  const grid = propsAt(rules, 'picker__grid', widthPx);
  const card = propsAt(rules, 'pcard', widthPx);
  const body = propsAt(rules, 'pcard__body', widthPx);
  const sizes = propsAt(rules, 'sizes', widthPx);
  const chip = propsAt(rules, 'sizes__btn', widthPx);

  const cardPx = Math.min(widthPx - side(wrap), px(grid['max-width']));
  const rowPx = cardPx - side(card) - side(body);
  const gapPx = px(sizes['column-gap']);
  const chipPx = (rowPx - gapPx * (WHOLE_LECHON_SIZES - 1)) / WHOLE_LECHON_SIZES;
  const fontPx = px(chip['font-size']);
  return {
    insidePx: chipPx - 2 * CHIP_BORDER_PX,
    labelPx: (LABEL_PX * fontPx) / LABEL_FONT_PX,
    fontPx,
    smallestFontPx: px(SMALLEST_FONT),
    font: chip['font-size'],
    pickerStyle: { card, body, gap: sizes['column-gap'], font: chip['font-size'] },
  };
}

/* Up to 400px the card is as wide as the screen allows, so the chip width
   follows from the screen width. Wider screens use the normal spacing,
   which the next test holds, and the browser check in #32 measures them. */
test('from 320px to 400px every whole lechon label fits its chip with 2px to spare', () => {
  const rules = pageCssRules('/');
  for (let w = 320; w <= 400; w++) {
    const { insidePx, labelPx, fontPx, smallestFontPx, font } = chipsAt(rules, w);
    assert.match(font, /^var\(--text-[\w-]+\)$/, `at ${w}px the chip text size ${font} is not a type scale token`);
    assert.ok(fontPx >= smallestFontPx, `at ${w}px the chip text is ${fontPx}px, below --text-xs (${smallestFontPx}px)`);
    assert.ok(
      insidePx >= labelPx + SPARE_PX,
      `at ${w}px "25 kg" is ${labelPx.toFixed(2)}px wide in a ${insidePx.toFixed(2)}px chip`,
    );
  }
});

test('from 340px up, the picker keeps its normal padding, gap and chip text', () => {
  const rules = pageCssRules('/');
  const normal = chipsAt(
    rules.filter((r) => r.at.length === 0),
    FITS_FROM_PX,
  ).pickerStyle;
  for (let w = FITS_FROM_PX; w <= 1440; w += 10) {
    assert.deepEqual(chipsAt(rules, w).pickerStyle, normal, `at ${w}px the picker differs from its normal look`);
  }
});

test('the size chips stay in one row and 44px tall at every width', () => {
  const rules = pageCssRules('/');
  // One equal column per chip: the row has --n columns, and the page sets
  // --n to the number of whole lechon sizes.
  const row = loadPage('/').html.match(/<fieldset\b[^>]*\bclass="[^"]*\bsizes\b[^>]*>/)?.[0] ?? '';
  assert.match(row, new RegExp(`--n:\\s*${WHOLE_LECHON_SIZES}\\b`), 'the whole lechon row is not 5 columns');
  const columns = ownRules(rules, 'sizes').filter((r) => /grid-template-columns/.test(r.decls));
  assert.ok(columns.some((r) => r.at.length === 0), 'the chip row sets no columns');
  for (const r of columns) {
    assert.match(r.decls, /grid-template-columns:\s*repeat\(var\(--n\),\s*minmax\(0,\s*1fr\)\)/, 'the chips are not one column each');
  }
  const chip = ownRules(rules, 'sizes__btn');
  const base = chip.filter((r) => r.at.length === 0).flatMap((r) => declarations(r.decls));
  assert.ok(base.some(([p, v]) => p === 'min-height' && v === 'var(--tap-min)'), 'no 44px minimum height');
  assert.ok(base.some(([p, v]) => p === 'white-space' && v === 'nowrap'), 'the labels can wrap');
  // Only the one base rule sets a chip's row, height or wrapping.
  const ROW_OR_HEIGHT = /^(?:(?:min-|max-)?(?:height|block-size)|white-space|grid-(?:row|area)(?:-start|-end)?)$/;
  const setters = chip.filter((r) => declarations(r.decls).some(([p]) => ROW_OR_HEIGHT.test(p)));
  assert.equal(setters.length, 1, `${setters.length} rules set a chip's row, height or wrapping: ${setters.map((r) => r.selector).join(' | ')}`);
});
