// The About crew and its consent switch (issue #19). The built page only
// shows the shipped state (consent off), so this check calls the rule that
// picks the crew tiles directly, with made-up photos. Turning the switch on
// alone must never put a placeholder tile or a raw file name on the page:
// a tile shows only once its photo is in the build.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crewToShow } from '../src/data/about.ts';

const cleared = [
  { image: 'a.jpg', alt: 'Cleared A' },
  { image: 'b.jpg', alt: 'Cleared B' },
];
const waiting = [
  { alt: 'Faces C', hasFaces: true },
  { alt: 'Faces D', hasFaces: true },
];
const added = [
  { image: 'c.jpg', alt: 'Faces C', hasFaces: true },
  { image: 'd.jpg', alt: 'Faces D', hasFaces: true },
];
const alts = (tiles) => tiles.map((t) => t.alt);

test('consent off: only the cleared photos show', () => {
  assert.deepEqual(alts(crewToShow([...cleared, ...waiting], false)), ['Cleared A', 'Cleared B']);
});

test('consent off: photos with faces stay off even once their files are added', () => {
  assert.deepEqual(alts(crewToShow([...cleared, ...added], false)), ['Cleared A', 'Cleared B']);
});

test('consent on alone: a tile without its photo never shows', () => {
  assert.deepEqual(alts(crewToShow([...cleared, ...waiting], true)), ['Cleared A', 'Cleared B']);
});

test('consent on and both photos added: all four tiles show', () => {
  assert.deepEqual(alts(crewToShow([...cleared, ...added], true)), ['Cleared A', 'Cleared B', 'Faces C', 'Faces D']);
});
