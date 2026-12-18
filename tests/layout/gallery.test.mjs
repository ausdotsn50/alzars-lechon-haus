// The Gallery page's full-screen viewer: every photo and clip shows whole,
// in its own shape, between the top of the window and the bar with the
// count. The clips are both portrait and landscape, so each one is checked
// on upright phones, phones on their side, a tablet and a desktop.
// A swipe steps the viewer, but a drag along a clip's progress bar does not.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { px, withTab } from './browser.mjs';

/** Window sizes as [width, height]. */
const WINDOWS = [[320, 568], [375, 667], [390, 844], [667, 375], [844, 390], [768, 1024], [1440, 900]];

/** In the page: open tile n in the viewer, wait for its file, and measure it. */
async function measureTile(n) {
  const tile = document.querySelectorAll('[data-lb]')[n];
  const dlg = document.querySelector('[data-lightbox]');
  tile.click();
  const media = dlg.querySelector('[data-stage]').firstElementChild;
  const clip = media.tagName === 'VIDEO';
  if (!clip) await media.decode();
  else if (media.readyState < 1) {
    await new Promise((resolve, reject) => {
      media.addEventListener('loadedmetadata', resolve, { once: true });
      media.addEventListener('error', () => reject(new Error(`cannot load ${media.src}`)), { once: true });
    });
  }
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const { left, top, right, bottom, width, height } = media.getBoundingClientRect();
  const out = {
    name: tile.getAttribute('href').split('/').pop(),
    box: { left, top, right, bottom, width, height },
    shape: clip ? media.videoWidth / media.videoHeight : media.naturalWidth / media.naturalHeight,
    barTop: dlg.querySelector('.lb__bar').getBoundingClientRect().top,
    windowWidth: innerWidth,
  };
  // The viewer empties itself on the close event, which comes later.
  const closed = new Promise((r) => dlg.addEventListener('close', r, { once: true }));
  dlg.close();
  await closed;
  return out;
}

test('/gallery/: the viewer shows every photo and clip whole', async () => {
  const failures = [];
  await withTab(async (tab) => {
    for (const [width, height] of WINDOWS) {
      await tab.setWidth(width);
      await tab.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
      await tab.load('/gallery/');
      const count = await tab.run(() => document.querySelectorAll('[data-lb]').length);
      assert.ok(count > 0, 'no tiles on /gallery/');
      for (let n = 0; n < count; n++) {
        const { name, box, shape, barTop, windowWidth } = await tab.run(measureTile, n);
        const at = `/gallery/ at ${width}x${height}: ${name}`;
        const size = `${px(box.width)} by ${px(box.height)}`;
        if (box.width < 1 || box.height < 1) failures.push(`${at} does not show (${size})`);
        else if (Math.abs(box.width / box.height / shape - 1) > 0.02) failures.push(`${at} is stretched (${size})`);
        if (box.left < -0.5 || box.right > windowWidth + 0.5) failures.push(`${at} runs off the side (${size})`);
        if (box.top < -0.5 || box.bottom > barTop + 0.5) failures.push(`${at} runs off the top or under the bar (${size})`);
      }
    }
  });
  assert.equal(failures.length, 0, failures.join('\n'));
});

/**
 * In the page: open a clip, then drag a finger sideways on it, `up` px
 * above its bottom edge. Returns the viewer's count before and after. The
 * touches go straight to the clip: Chrome keeps the touches on its own clip
 * controls, so a real drag there cannot show what another browser does.
 */
async function dragOnClip(up) {
  const dlg = document.querySelector('[data-lightbox]');
  const count = () => dlg.querySelector('[data-count]').textContent;
  document.querySelector('[data-lb][data-kind="clip"]').click();
  const target = dlg.querySelector('[data-stage] video');
  if (target.readyState < 1) await new Promise((r) => target.addEventListener('loadedmetadata', r, { once: true }));
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const { left, bottom } = target.getBoundingClientRect();
  const before = count();
  const finger = (x) => new Touch({ identifier: 1, target, clientX: left + x, clientY: bottom - up });
  const send = (type, touches, changedTouches) =>
    target.dispatchEvent(new TouchEvent(type, { bubbles: true, touches, changedTouches }));
  send('touchstart', [finger(40)], [finger(40)]);
  send('touchend', [], [finger(200)]);
  return { before, after: count() };
}

test('/gallery/: a swipe on a clip steps the viewer, but a drag along its progress bar does not', async () => {
  await withTab(async (tab) => {
    await tab.setWidth(375);
    await tab.load('/gallery/');
    // Chrome draws the progress bar 22px above the clip's bottom edge
    // (measured at 375px, 2026-12-18).
    const bar = await tab.run(dragOnClip, 22);
    assert.equal(bar.after, bar.before, '/gallery/ at 375px: a drag along the progress bar left the clip');
    await tab.load('/gallery/');
    const picture = await tab.run(dragOnClip, 140);
    assert.notEqual(picture.after, picture.before, '/gallery/ at 375px: a swipe on the clip did not step the viewer');
  });
});
