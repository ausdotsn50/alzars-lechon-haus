import type { ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';

/**
 * Registry so data files can reference a photo by filename while components
 * still hand Astro a real static import (required by astro:assets).
 *
 * The four owner-supplied files live in src/assets/images/. Swapping a photo
 * is a file drop at the same name — no code change. See CLAUDE.md.
 */
const files = import.meta.glob<{ default: ImageMetadata }>(
  '../assets/images/*.{jpg,jpeg,png,webp}',
  { eager: true }
);

const byName = new Map<string, ImageMetadata>(
  Object.entries(files).map(([path, mod]) => [path.split('/').pop()!, mod.default])
);

export function img(filename: string): ImageMetadata {
  const found = byName.get(filename);
  if (!found) {
    throw new Error(
      `Image "${filename}" not found in src/assets/images/. ` +
        `Available: ${[...byName.keys()].join(', ') || '(none)'}`
    );
  }
  return found;
}

/** A page's share image (og:image): a plain 1200 × 630 crop of one of its
 *  photos, by filename. `position` moves the crop ('top', 'bottom', …) to
 *  keep something out of the frame. Returns the built file's site path. */
export async function shareImage(filename: string, position = 'center'): Promise<string> {
  const og = await getImage({
    src: img(filename),
    width: 1200,
    height: 630,
    fit: 'cover',
    position,
    format: 'jpg',
  });
  return og.src;
}
