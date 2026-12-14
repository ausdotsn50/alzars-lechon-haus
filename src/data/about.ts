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
    "Alzar's Lechon Haus is a local, family-owned lechon business in Allen, Northern Samar. It was started by the Almazan-Zartiga family, from the same town, during Christmas 2025.",
    'We wanted a simple business that could bring in some income for the family, so we roasted lechon the way it is done here: over wood and charcoal, fresh for each order.',
    'Since then, we have served lechon for Christmas, New Year, birthdays and fiestas in barangays all around Allen, Victoria and nearby towns. Today, we continue to roast every order the same way.',
    'To our suki and to every family who has trusted us with their handaan: thank you for making us part of your celebrations.',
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

/* Behind the scenes: the work that goes into an order, chosen by the
   family on 2026-12-14. Faces shown are family only (the people in the
   family portrait); any other face is cropped out. Hands and bodies with
   no face may stay. */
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
  {
    image: 'seasoning-the-belly.jpg',
    alt: 'Hands rubbing seasoning into a raw pork belly, beside a bowl of garlic, onion and bay leaves.',
    position: '50% 15%',
  },
  {
    image: 'whole-lechon-spit-roast.jpg',
    alt: 'A whole lechon just off the fire, held up on its spit over foil.',
    position: '50% 35%',
  },
  {
    image: 'lechon-belly-rolls-on-cardboard.jpg',
    alt: 'Three roasted lechon belly rolls on one spit, resting on cardboard.',
    position: '50% 60%',
  },
  {
    image: 'whole-lechon-boxed.jpg',
    alt: 'Laying a whole lechon into its long cardboard box.',
    position: '50% 45%',
  },
  {
    image: 'strapping-the-box.jpg',
    alt: 'Strapping the box shut around a whole lechon for delivery.',
    position: '50% 40%',
  },
];

/* The Behind the scenes tiles that reach the page: every tile with its photo in the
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

/* The four roast steps, with the photos the family chose (2026-12-14).
   The Prep and Pack photos also appear in Behind the scenes. The Roast
   photo is a still from the family's video of the belly in the pit. */
export const steps: Step[] = [
  {
    id: 'prep',
    label: 'Prep',
    title: 'Seasoned the day before',
    text: 'We season each pork belly and whole pig with garlic and spices, stuff it with lemongrass, and let it rest overnight.',
    image: 'new-year-belly-prep.jpg',
    alt: 'The father pricking a pork belly before seasoning, with bundles of lemongrass beside it.',
    position: '50% 10%',
  },
  {
    id: 'roast',
    label: 'Roast',
    title: 'Hours over the coals',
    text: 'The lechon turns on a spit over wood and charcoal for hours, until the skin is crisp and glassy.',
    image: 'lechon-belly-roasting-in-pit.jpg',
    alt: 'Lechon belly rolls on a spit, roasting over the flames of the pit.',
    position: '50% 40%',
  },
  {
    id: 'ready',
    label: 'Ready',
    title: 'Off the spit, glossy and hot',
    text: 'When the skin crackles and the meat is cooked through, it comes off the spit and goes straight to packing.',
    image: 'lechon-on-spit-over-coals.jpg',
    alt: 'A whole lechon on its spit over glowing coals in a block-walled pit, its skin roasted gold.',
  },
  {
    id: 'pack',
    label: 'Pack',
    title: 'Packed for your table',
    text: 'We wrap it in paper, box it, and deliver it free within Allen on the date you booked.',
    image: 'lechon-packed-for-delivery.jpg',
    alt: 'Father and son wrapping a whole lechon in yellow paper and cardboard for delivery.',
    position: '50% 45%',
  },
];
