// Launch gate: a production build fails while placeholder content is in it.
//
// Placeholders are allowed on previews, because pages are built before their
// photos, copy and GCash QR are ready. A merge to main deploys to the live
// site, so Vercel runs this script after `astro build` (vercel.json
// buildCommand). It scans every HTML file in dist/ for the markers below.
//
//   VERCEL_ENV=production  -> any marker fails the build
//   otherwise              -> lists the markers and passes
//   --strict               -> fails on any marker, wherever it runs (npm run gate)
//
// Add a marker when a new kind of placeholder ships.

import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const MARKERS = [
  'Placeholder:', // placeholder copy in the data files
  'gcash-qr-placeholder', // the stand-in GCash QR on Contact
];

const DIST = fileURLToPath(new URL('../dist/', import.meta.url));
const strict = process.argv.includes('--strict') || process.env.VERCEL_ENV === 'production';

function htmlFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return htmlFiles(path);
    return entry.name.endsWith('.html') ? [path] : [];
  });
}

const hits = [];
for (const file of htmlFiles(DIST)) {
  const text = readFileSync(file, 'utf8');
  for (const marker of MARKERS) {
    const count = text.split(marker).length - 1;
    if (count > 0) hits.push(`  ${relative(DIST, file)}: ${count} × "${marker}"`);
  }
}

if (hits.length === 0) {
  console.log('Launch gate: no placeholder content in the build.');
  process.exit(0);
}

console.log(`Launch gate: placeholder content in the build:\n${hits.join('\n')}`);
if (strict) {
  console.error('Launch gate: FAILED. Replace the placeholders before this goes live.');
  process.exit(1);
}
console.log('Launch gate: not a production build, so placeholders are allowed.');
