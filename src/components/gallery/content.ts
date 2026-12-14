/*
 * What the Gallery page shows (issue 12; "What goes on each page", issue 4):
 * finished food and packaging photos from the owner's folder, the photos in
 * gallery.json, and the six approved clips (made smaller for the web, in
 * public/clips). No raw or prep shots. All text is placeholder.
 *
 * Photos from the owner's folder were converted from HEIC, turned upright
 * and stripped of phone metadata: dinuguan-tray-with-chili,
 * lechon-belly-in-box, lechon-belly-rolls-on-banana-leaf,
 * two-boxes-ready-night, whole-lechon-on-foil-for-packing,
 * whole-lechon-on-table, whole-lechon-wrapped-night.
 */
import gallery from '../../data/gallery.json';

export type Category = 'whole' | 'belly' | 'dinuguan' | 'packed';

export interface Photo {
  kind: 'photo';
  file: string;
  alt: string;
  cat: Category;
  /** CSS object-position of the square crop. */
  position?: string;
}
export interface Clip {
  kind: 'clip';
  /** Base name in public/clips: <name>.mp4 and its poster <name>.jpg. */
  name: string;
  alt: string;
  cat: Category;
}
export type Item = Photo | Clip;

export const categories: { key: Category; label: string }[] = [
  { key: 'whole', label: 'Whole lechon' },
  { key: 'belly', label: 'Lechon belly' },
  { key: 'dinuguan', label: 'Dinuguan' },
  { key: 'packed', label: 'Packed for delivery' },
];

export const banner = {
  eyebrow: 'Gallery',
  title: 'Fresh from the pit',
  text: 'Placeholder: photos and clips from our recent orders, from the coals to your table.',
};

/* Alt text and crop for the gallery.json photos come from that file. */
const galleryEntry = (file: string) =>
  gallery.items.find((i) => i.file === file)! as { alt: string; position?: string };
const fromJson = (file: string, cat: Category): Photo => ({
  kind: 'photo',
  file,
  alt: galleryEntry(file).alt,
  cat,
  position: galleryEntry(file).position,
});

export const photos: Photo[] = [
  // Whole lechon
  fromJson('whole-lechon-finished-on-foil.jpg', 'whole'),
  {
    kind: 'photo',
    file: 'whole-lechon-on-table.jpg',
    alt: 'A whole lechon with a garnish on its head, laid out on foil on a long table.',
    cat: 'whole',
  },
  {
    kind: 'photo',
    file: 'whole-lechon-spit-roast.jpg',
    alt: 'A finished whole lechon held up on its spit over foil, seen head on.',
    cat: 'whole',
    position: 'center 30%',
  },
  fromJson('whole-lechon-at-night-event.jpg', 'whole'),
  fromJson('lechon-on-spit-over-coals.jpg', 'whole'),
  // Lechon belly
  fromJson('lechon-belly-in-foil.jpg', 'belly'),
  {
    kind: 'photo',
    file: 'lechon-belly-bilao-top-down.jpg',
    alt: 'A sliced lechon belly roll on banana leaf in a woven bilao, seen from above.',
    cat: 'belly',
  },
  fromJson('lechon-belly-crackling-banana-leaf.jpg', 'belly'),
  {
    kind: 'photo',
    file: 'lechon-belly-rolls-on-banana-leaf.jpg',
    alt: 'Three lechon belly rolls on one spit, resting on a bed of banana leaves.',
    cat: 'belly',
  },
  // Dinuguan
  fromJson('dinuguan-trays.jpg', 'dinuguan'),
  {
    kind: 'photo',
    file: 'dinuguan-tray-with-chili.jpg',
    alt: 'A tray of dinuguan topped with yellow chilies and a bay leaf.',
    cat: 'dinuguan',
  },
  // Packed for delivery
  fromJson('lechon-packed-for-delivery.jpg', 'packed'),
  {
    kind: 'photo',
    file: 'whole-lechon-on-foil-for-packing.jpg',
    alt: 'A whole lechon laid on foil over cardboard, ready to be wrapped.',
    cat: 'packed',
  },
  {
    kind: 'photo',
    file: 'whole-lechon-boxed.jpg',
    alt: 'A whole lechon being set into its long cardboard box.',
    cat: 'packed',
  },
  {
    kind: 'photo',
    file: 'lechon-belly-in-box.jpg',
    alt: 'A lechon belly roll in a foil-lined cardboard box.',
    cat: 'packed',
  },
  {
    kind: 'photo',
    file: 'whole-lechon-wrapped-night.jpg',
    alt: 'A whole lechon wrapped in yellow paper and strapped into its box at night.',
    cat: 'packed',
  },
  {
    kind: 'photo',
    file: 'two-boxes-ready-night.jpg',
    alt: 'Two boxed and strapped lechon orders on a table at night, ready to go.',
    cat: 'packed',
  },
];

export const clips: Clip[] = [
  { kind: 'clip', name: 'whole-lechon-glossy-skin-1', alt: 'Clip: the glossy skin of a whole lechon on its spit at night.', cat: 'whole' },
  { kind: 'clip', name: 'whole-lechon-glossy-skin-2', alt: 'Clip: a close look along the shining skin of a whole lechon.', cat: 'whole' },
  { kind: 'clip', name: 'whole-lechon-glossy-skin-3', alt: 'Clip: a whole lechon on its spit, the camera moving along its back.', cat: 'whole' },
  { kind: 'clip', name: 'whole-lechon-skin-closeup', alt: 'Clip: the crackling skin of a whole lechon, very close.', cat: 'whole' },
  { kind: 'clip', name: 'lechon-belly-on-coals', alt: 'Clip: lechon belly rolls turning over glowing coals, smoke rising.', cat: 'belly' },
  { kind: 'clip', name: 'dinuguan-tray-closeup', alt: 'Clip: a close look over trays of dinuguan.', cat: 'dinuguan' },
];

/** Photos and clips together, by category, photos first in each. */
export const gridItems: Item[] = categories.flatMap((c) => [
  ...photos.filter((p) => p.cat === c.key),
  ...clips.filter((p) => p.cat === c.key),
]);
