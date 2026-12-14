// Helpers for checks on the built site (the output of `astro build` in dist/).
// The checks read only what a visitor or Facebook gets: pages, links,
// metadata and files. They never import components or source data, so the
// expected values in each check come from the spec, not from the code. The one
// exception is the Messenger base address: it is the business's own Messenger
// chat, set once in src/data/site.json, so the checks read it from there.
//
// Add a check: create tests/<topic>.test.mjs, import what you need from
// './site.mjs', and write `test(...)` blocks with node:test and node:assert.
// `npm test` builds the site, then runs every tests/*.test.mjs file.

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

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
 * ('@container (width>=28rem)'). It reads the page's <style> blocks and its
 * linked stylesheets in dist/, so a rule counts wherever the build puts it.
 */
export function pageCssRules(route) {
  const html = readFileSync(pageFile(route), 'utf8');
  const inline = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]);
  const linked = [...html.matchAll(/<link\b[^>]*>/gi)]
    .map((m) => attrs(m[0]))
    .filter((a) => a.rel === 'stylesheet' && a.href?.startsWith('/'))
    .map((a) => readDist(a.href));
  const css = [...inline, ...linked].join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = [];
  const stack = [];
  let buf = '';
  for (const ch of css) {
    if (ch === '{') {
      stack.push(buf.trim());
      buf = '';
    } else if (ch === '}') {
      const head = stack.pop() ?? '';
      if (!head.startsWith('@')) {
        rules.push({ selector: head, decls: buf.trim(), at: stack.filter((s) => s.startsWith('@')) });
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
