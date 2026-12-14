// Home page size picker (issue #42): the size chips stay in one row at every
// width, each at least 44px tall, with "kg" on each chip. These checks read
// the HTML and CSS text. tests/layout/ measures the chips in a browser at
// every width: each label fits its chip with 2px to spare.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadPage, pageCssRules } from './site.mjs';

const WHOLE_LECHON_SIZES = 5;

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
