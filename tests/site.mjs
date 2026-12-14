// Helpers for checks on the built site (the output of `astro build` in dist/).
// The checks read only what a visitor or Facebook gets: pages, links,
// metadata and files. They never import components or source data, so the
// expected values in each check come from the spec, not from the code. There
// are two exceptions. The Messenger base address is the business's own
// Messenger chat, set once in src/data/site.json, so the checks read it from
// there. The font checks read vercel.json, because the response headers that
// a visitor gets come from there and not from dist/.
//
// Add a check: create tests/<topic>.test.mjs, import what you need from
// './site.mjs', and write `test(...)` blocks with node:test and node:assert.
// `npm test` builds the site, then runs every tests/*.test.mjs file.
// These checks cannot measure rendered sizes. tests/layout/ measures the
// pages in a browser (`npm run test:layout`).

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { brotliDecompressSync } from 'node:zlib';

/** Absolute path of the build output. */
export const DIST = fileURLToPath(new URL('../dist/', import.meta.url));

/** The live site address. Every absolute address on the site uses it. */
export const SITE_URL = 'https://alzars-lechon-haus.vercel.app';

/** The Messenger chat address every Messenger Link starts with (site data). */
export const MESSENGER_BASE = JSON.parse(
  readFileSync(new URL('../src/data/site.json', import.meta.url), 'utf8')
).contact.messengerBase;

/** Path in dist/ of the HTML file for a route ('/', '/menu/', '/menu'). */
export function pageFile(route) {
  const clean = route.replace(/^\/+|\/+$/g, '');
  return join(DIST, clean, 'index.html');
}

/** True when the build output has a page for the route. */
export function pageExists(route) {
  return existsSync(pageFile(route));
}

/**
 * True when the build output has the file that a site path or absolute
 * address names ('/og-default.jpg' or 'https://…/og-default.jpg').
 * A path that ends in '/' names that folder's index.html.
 */
export function distFileExists(pathOrUrl) {
  let path = new URL(pathOrUrl, SITE_URL).pathname;
  if (path.endsWith('/')) path += 'index.html';
  return existsSync(join(DIST, decodeURIComponent(path)));
}

/** Text of a file in dist/, by its path in the build ('sitemap-0.xml'). */
export function readDist(path) {
  return readFileSync(join(DIST, path), 'utf8');
}

/** File names at the top of dist/ (to find files such as sitemap-*.xml). */
export function distFiles() {
  return readdirSync(DIST);
}

/**
 * The CSS a browser applies to a page, as flat rules: { selector, decls, at },
 * where `at` lists the preludes of the at-rules around the rule
 * ('@container (width>=28em)'). It reads the page's <style> blocks and the
 * site's own stylesheets that the page links for the screen, so a rule
 * counts wherever the build puts it.
 */
export function pageCssRules(route) {
  return cssRules(pageCss(route));
}

/** The CSS text a page applies: its <style> blocks, then its own linked stylesheets. */
function pageCss(route) {
  const html = readFileSync(pageFile(route), 'utf8');
  const inline = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]);
  const linked = linkTags(html)
    .filter(isScreenStylesheet)
    .map((a) => readDist(decodeURIComponent(new URL(a.href, SITE_URL).pathname)));
  return [...inline, ...linked].join('\n');
}

/**
 * The @font-face rules a page applies, in source order, as
 * { family, style, src, ranges }: `src` is the first url() path and `ranges`
 * the unicode-range as [first, last] code point pairs (all of Unicode when
 * the rule has no unicode-range). It does not read data: URLs, which the
 * site does not use.
 */
export function pageFontFaces(route) {
  const css = pageCss(route).replace(/\/\*[\s\S]*?\*\//g, '');
  return [...css.matchAll(/@font-face\s*\{([^}]*)\}/g)].map((m) => {
    const decls = Object.fromEntries(
      m[1].split(';').filter((d) => d.includes(':')).map((d) => {
        const i = d.indexOf(':');
        return [d.slice(0, i).trim().toLowerCase(), d.slice(i + 1).trim()];
      })
    );
    const ranges = (decls['unicode-range'] ?? 'U+0-10FFFF').split(',').map((r) => {
      const [first, last = first] = r.trim().replace(/^U\+/i, '').split('-');
      // A wildcard range such as U+?? (the minified U+0000-00FF) runs from
      // its digits with every ? as 0 to its digits with every ? as F.
      const range = [parseInt(first.replaceAll('?', '0'), 16), parseInt(last.replaceAll('?', 'F'), 16)];
      if (range.some(Number.isNaN)) throw new Error(`unreadable unicode-range: ${r}`);
      return range;
    });
    return {
      family: decls['font-family'].replace(/^['"]|['"]$/g, ''),
      style: decls['font-style'] ?? 'normal',
      src: new URL(decls.src.match(/url\(\s*['"]?([^'")]+)/)[1], SITE_URL).pathname,
      ranges,
    };
  });
}

// WOFF2 table tags by their index in the table directory (WOFF2 spec, 5.1).
const WOFF2_TAGS = ['cmap', 'head', 'hhea', 'hmtx', 'maxp', 'name', 'OS/2', 'post', 'cvt ', 'fpgm', 'glyf', 'loca', 'prep', 'CFF ', 'VORG', 'EBDT', 'EBLC', 'gasp', 'hdmx', 'kern', 'LTSH', 'PCLT', 'VDMX', 'vhea', 'vmtx', 'BASE', 'GDEF', 'GPOS', 'GSUB', 'EBSC', 'JSTF', 'MATH', 'CBDT', 'CBLC', 'COLR', 'CPAL', 'SVG ', 'sbix', 'acnt', 'avar', 'bdat', 'bloc', 'bsln', 'cvar', 'fdsc', 'feat', 'fmtx', 'fvar', 'gvar', 'hsty', 'just', 'lcar', 'mort', 'morx', 'opbd', 'prop', 'trak', 'Zapf', 'Silf', 'Glat', 'Gloc', 'Feat', 'Sill'];

/**
 * True when the WOFF2 font at a site path ('/fonts/x.woff2') maps the
 * character to a glyph in its cmap table (formats 4 and 12).
 */
export function fontHasChar(path, char) {
  const file = readFileSync(join(DIST, decodeURIComponent(path)));
  if (file.toString('latin1', 0, 4) !== 'wOF2') throw new Error(`${path} is not a WOFF2 file`);
  const numTables = file.readUInt16BE(12);
  let pos = 48;
  const base128 = () => {
    let value = 0;
    for (;;) {
      const byte = file[pos++];
      value = value * 128 + (byte & 0x7f);
      if (!(byte & 0x80)) return value;
    }
  };
  // The tables sit one after another in one Brotli stream, in directory order.
  let offset = 0;
  let cmap;
  for (let i = 0; i < numTables; i++) {
    const flags = file[pos++];
    let tag = WOFF2_TAGS[flags & 0x3f];
    if ((flags & 0x3f) === 63) {
      tag = file.toString('latin1', pos, pos + 4);
      pos += 4;
    }
    const version = flags >> 6;
    const origLength = base128();
    const transformed = tag === 'glyf' || tag === 'loca' ? version === 0 : version !== 0;
    const length = transformed ? base128() : origLength;
    if (tag === 'cmap') cmap = { offset, length };
    offset += length;
  }
  if (!cmap) return false;
  const data = brotliDecompressSync(file.subarray(pos, pos + file.readUInt32BE(20)));
  return cmapHas(data.subarray(cmap.offset, cmap.offset + cmap.length), char.codePointAt(0));
}

/** True when a cmap table's Unicode subtables map the code point to a glyph. */
function cmapHas(cmap, cp) {
  for (let i = 0; i < cmap.readUInt16BE(2); i++) {
    const rec = 4 + i * 8;
    const platform = cmap.readUInt16BE(rec);
    const encoding = cmap.readUInt16BE(rec + 2);
    if (!(platform === 0 || (platform === 3 && (encoding === 1 || encoding === 10)))) continue;
    const t = cmap.subarray(cmap.readUInt32BE(rec + 4));
    const format = t.readUInt16BE(0);
    if (format === 4) {
      const segs = t.readUInt16BE(6) / 2;
      for (let s = 0; s < segs; s++) {
        const end = t.readUInt16BE(14 + s * 2);
        const start = t.readUInt16BE(16 + segs * 2 + s * 2);
        if (cp < start || cp > end) continue;
        const deltaAt = 16 + segs * 4 + s * 2;
        const rangeAt = 16 + segs * 6 + s * 2;
        const delta = t.readUInt16BE(deltaAt);
        const rangeOffset = t.readUInt16BE(rangeAt);
        let glyph = (cp + delta) & 0xffff;
        if (rangeOffset) {
          glyph = t.readUInt16BE(rangeAt + rangeOffset + (cp - start) * 2);
          if (glyph) glyph = (glyph + delta) & 0xffff;
        }
        if (glyph) return true;
      }
    } else if (format === 12) {
      for (let g = 0; g < t.readUInt32BE(12); g++) {
        const at = 16 + g * 12;
        const start = t.readUInt32BE(at);
        if (cp < start || cp > t.readUInt32BE(at + 4)) continue;
        if (t.readUInt32BE(at + 8) + (cp - start) !== 0) return true;
        break; // glyph 0 means "no glyph": try the next subtable
      }
    }
  }
  return false;
}

/** Attributes of every <link> tag in an HTML text. */
export function linkTags(html) {
  return [...html.matchAll(/<link\b[^>]*>/gi)].map((m) => attrs(m[0]));
}

/** True when a <link> loads one of the site's own stylesheets for the screen. */
function isScreenStylesheet(a) {
  const rels = (a.rel ?? '').toLowerCase().split(/\s+/);
  if (!rels.includes('stylesheet') || !a.href) return false;
  if (a.media && !/\b(?:all|screen)\b/i.test(a.media)) return false;
  return new URL(a.href, SITE_URL).origin === new URL(SITE_URL).origin;
}

/**
 * The style rules of a CSS text, as pageCssRules gives them. Comments,
 * statements such as @import, the inside of strings and keyframe steps are
 * not rules. A nested rule gets its parent's selector ('&' or a descendant).
 * An at-rule block with declarations is a rule whose selector is its prelude
 * ('@view-transition').
 */
export function cssRules(css) {
  const rules = [];
  const open = []; // { head, selector, decls } of each open block
  let buf = '';
  for (let i = 0; i < css.length; i++) {
    const ch = css[i];
    if (ch === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2);
      i = end < 0 ? css.length : end + 1;
    } else if (ch === '"' || ch === "'") {
      let j = i + 1;
      while (j < css.length && css[j] !== ch) j += css[j] === '\\' ? 2 : 1;
      buf += css.slice(i, j + 1);
      i = j;
    } else if (ch === ';' && buf.trim().startsWith('@')) {
      buf = '';
    } else if (ch === '{') {
      // In a nested rule, the declarations before the selector are the parent's.
      const cut = buf.lastIndexOf(';');
      if (cut >= 0 && open.length) open.at(-1).decls += buf.slice(0, cut + 1);
      const head = buf.slice(cut + 1).trim();
      const parent = open.findLast((b) => b.selector);
      let selector = null;
      if (!head.startsWith('@') && !open.some((b) => /^@(?:-\w+-)?keyframes\b/.test(b.head))) {
        if (!parent) selector = head;
        else if (head.includes('&')) selector = head.replaceAll('&', parent.selector);
        else selector = `${parent.selector} ${head}`;
      }
      open.push({ head, selector, decls: '' });
      buf = '';
    } else if (ch === '}') {
      const block = open.pop();
      const decls = ((block?.decls ?? '') + buf).trim();
      const selector = block?.selector ?? (block?.head.startsWith('@') && decls ? block.head : null);
      if (selector) {
        const at = open.filter((b) => b.head.startsWith('@')).map((b) => b.head);
        rules.push({ selector, decls, at });
      }
      buf = '';
    } else {
      buf += ch;
    }
  }
  return rules;
}

/** Route of every built page ('/', '/order/', …): each index.html in dist/. */
export function allPages() {
  return readdirSync(DIST, { recursive: true })
    .map((f) => String(f).split('\\').join('/'))
    .filter((f) => f === 'index.html' || f.endsWith('/index.html'))
    .map((f) => '/' + f.slice(0, -'index.html'.length))
    .sort();
}

/** Decode the HTML entities that Astro writes into attribute values. */
export function decodeEntities(s) {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

/** Attributes of one tag's source ('<a href="/x" class="y">') as an object. */
export function attrs(tag) {
  const out = {};
  const inner = tag.replace(/^<\s*[\w-]+/, '').replace(/\/?>$/, '');
  for (const m of inner.matchAll(/([^\s=<>"'\/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) {
    out[m[1].toLowerCase()] = decodeEntities(m[2] ?? m[3] ?? m[4] ?? '');
  }
  return out;
}

/** Text with tags removed and whitespace collapsed. */
export function textOf(html) {
  return decodeEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
  )
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Load a built page. Throws when the page does not exist.
 * Returns:
 *   html          the whole file
 *   meta(key)     content of <meta property|name="key">, or undefined
 *   ogImage       content of og:image
 *   links         every <a>: { href, text, attrs }
 *   linksIn(tag)  links inside the first <tag> element ('header', 'footer')
 *   images        every <img>, as its attributes ({ src, alt, … })
 *   imagesIn(tag) images inside the first <tag> element
 *   messengerLinks  links to the Messenger base address (MESSENGER_BASE)
 *   text          visible text of <body> (no scripts or styles)
 */
export function loadPage(route) {
  const file = pageFile(route);
  if (!existsSync(file)) throw new Error(`No built page for ${route} (${file})`);
  const html = readFileSync(file, 'utf8');
  return parsePage(html);
}

/** The same as loadPage, for an HTML string. */
export function parsePage(html) {
  const metas = [...html.matchAll(/<meta\b[^>]*>/gi)].map((m) => attrs(m[0]));
  const meta = (key) =>
    metas.find((a) => a.property === key || a.name === key)?.content;

  const linksFrom = (src) =>
    [...src.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/gi)].map((m) => {
      const a = attrs(m[0].slice(0, m[0].indexOf('>') + 1));
      return { href: a.href, text: textOf(m[1]), attrs: a };
    });

  const element = (tag) => {
    const m = html.match(new RegExp(`<${tag}\\b[\\s\\S]*?<\\/${tag}>`, 'i'));
    return m ? m[0] : '';
  };

  const imagesFrom = (src) => [...src.matchAll(/<img\b[^>]*>/gi)].map((m) => attrs(m[0]));

  const links = linksFrom(html);
  const body = element('body');

  return {
    html,
    meta,
    ogImage: meta('og:image'),
    links,
    linksIn: (tag) => linksFrom(element(tag)),
    images: imagesFrom(html),
    imagesIn: (tag) => imagesFrom(element(tag)),
    messengerLinks: links.filter((l) => l.href === MESSENGER_BASE || l.href?.startsWith(MESSENGER_BASE + '?')),
    text: textOf(body || html),
  };
}

/** The Order Message a Messenger Link carries (its `text` parameter), or null. */
export function orderMessage(href) {
  return new URL(href).searchParams.get('text');
}

/**
 * Every <loc> address in the sitemap: the index (sitemap-index.xml) and
 * each sitemap file it names. Returns { index, pages } as arrays of URLs.
 */
export function sitemapUrls() {
  const locs = (xml) => [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => decodeEntities(m[1]).trim());
  const index = locs(readDist('sitemap-index.xml'));
  const pages = index.flatMap((url) => locs(readDist(new URL(url).pathname)));
  return { index, pages };
}

/**
 * The JavaScript text a built page runs: its inline scripts, the site's own
 * script files it loads, and the site files those import.
 */
export function pageScripts(route) {
  const { html } = loadPage(route);
  const out = [];
  const seen = new Set();
  const load = (url) => {
    if (url.origin !== new URL(SITE_URL).origin || seen.has(url.pathname)) return;
    seen.add(url.pathname);
    const js = readDist(decodeURIComponent(url.pathname));
    out.push(js);
    for (const m of js.matchAll(/\bimport\s*(?:[\w${},*\s]+from\s*)?["']([^"']+)["']/g)) {
      load(new URL(m[1], url));
    }
  };
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const { src } = attrs(`<script ${m[1]}>`);
    if (src) load(new URL(src, SITE_URL));
    else out.push(m[2]);
  }
  return out;
}
