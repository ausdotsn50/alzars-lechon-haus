/*
 * Text and photos for the About page (issue 8, variant D). The copy was
 * drafted from the family's own account and approved on 2026-12-14: the
 * Almazan-Zartiga family started at Christmas 2025, as a simple business
 * for some extra income, and a year later roasts for suki. State only what
 * the family has told us.
 */

export const banner = {
  eyebrow: 'About',
  title: 'The people behind the fire',
  text: 'The Almazan-Zartiga family, roasting lechon over uling in Allen, Northern Samar.',
};

export const story = {
  heading: 'Our story',
  paragraphs: [
    "Alzar's Lechon Haus started at Christmas 2025. We are the Almazan-Zartiga family, and the name joins our two surnames: ALmazan and ZARtiga.",
    'We did not start from an old family recipe. We wanted a simple business that could bring in some income for the family, so we roasted lechon the way it is done here: over wood and charcoal, fresh for each order.',
    'A year later, we roast for suki who come back for their handaan, big and small. Thank you for letting our lechon be part of yours.',
  ],
  /* The family portrait runs the full width above the text, in its own
     landscape shape, so all six of us show on every screen. */
  family: {
    name: 'The Almazan-Zartiga family',
    role: 'Owners and roasters',
    image: 'almazan-zartiga-family.jpg',
    alt: 'The Almazan-Zartiga family, six of us in white shirts, smiling together for a family portrait.',
  },
};

/* A crew photo. `image` names its file in src/assets/images; a tile
   without one never renders. `hasFaces` marks a photo that shows faces:
   it shows only with the owner's consent (`crewConsent`). */
export interface PersonPhoto {
  image?: string;
  alt: string;
  hasFaces?: boolean;
  position?: string;
}

/*
 * The consent switch. The family agreed on 2026-12-14 to show their faces.
 * A tile still shows only with its photo in the build. If consent is ever
 * withdrawn, set this to false: every `hasFaces` tile leaves the page.
 */
export const crewConsent = true;

/* The crew: photos of family members at work. Only family members appear
   (the people in the family portrait); anyone else is cropped out or the
   photo is left out (decided 2026-12-14). */
export const crew: PersonPhoto[] = [
  {
    image: 'lechon-packed-for-delivery.jpg',
    alt: 'Father and son wrapping a whole lechon in yellow paper and cardboard for a fiesta.',
    hasFaces: true,
    position: '50% 40%',
  },
  {
    image: 'new-year-belly-prep.jpg',
    alt: 'The father preparing pork bellies for New Year, with bundles of lemongrass on the table.',
    hasFaces: true,
    position: '50% 35%',
  },
];

/* The crew tiles that reach the page: every tile with its photo in the
   build, and the photos with faces only with consent. */
export function crewToShow(photos: PersonPhoto[], consent: boolean): PersonPhoto[] {
  return photos.filter((p) => p.image && (consent || !p.hasFaces));
}

/* A step of the roast, in the "How we roast" timeline. */
export interface Step {
  id: string;
  label: string;
  title: string;
  text: string;
  image: string;
  alt: string;
  position?: string;
}

/* The crew takes the family packing photo, so the Pack step shows the
   lechon going into its box. */
export const steps: Step[] = [
  {
    id: 'prep',
    label: 'Prep',
    title: 'Seasoned the day before',
    text: 'We season each pork belly and whole pig with garlic and spices, stuff it with lemongrass, and let it rest overnight.',
    image: 'lechon-belly-raw-marinated.jpg',
    alt: 'Three raw pork bellies on a table, spread with garlic and spices, each with a bundle of lemongrass.',
    position: '50% 40%',
  },
  {
    id: 'roast',
    label: 'Roast',
    title: 'Hours over the coals',
    text: 'The lechon turns on a spit over wood and charcoal for hours, until the skin is crisp and glassy.',
    image: 'lechon-on-spit-over-coals.jpg',
    alt: 'A whole lechon turning on a spit over glowing coals in a block-walled pit, smoke rising behind it.',
  },
  {
    id: 'ready',
    label: 'Ready',
    title: 'Off the spit, glossy and hot',
    text: 'When the skin crackles and the meat is cooked through, it comes off the spit and goes straight to packing.',
    image: 'whole-lechon-at-night-event.jpg',
    alt: 'A whole lechon on its spit at an evening celebration, skin shining under the lights.',
  },
  {
    id: 'pack',
    label: 'Pack',
    title: 'Packed for your table',
    text: 'We wrap it in paper, box it, and deliver it free within Allen on the date you booked.',
    image: 'whole-lechon-boxed.jpg',
    alt: 'A whole lechon, roasted a deep glossy brown, being laid into a long cardboard box.',
    position: '50% 45%',
  },
];
