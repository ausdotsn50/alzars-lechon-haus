/*
 * Placeholder text and photos for the About page (issue 8, variant D). No
 * About copy exists yet ("What goes on each page", issue 4): every line
 * here stands in for the owner's own words. Keep it word for word until
 * the copywriting step.
 */

export const banner = {
  eyebrow: 'About',
  title: 'The people behind the fire',
  text: 'Placeholder: one line that says who we are and where we roast.',
};

export const story = {
  heading: 'Our story',
  paragraphs: [
    'Placeholder: how Alzar\'s Lechon Haus started, and who started it. Two or three sentences in the owner\'s own words.',
    'Placeholder: why we roast over wood and charcoal, and what the family does differently. This paragraph is about as long as the first one.',
    'Placeholder: a short closing line about the town and the people we cook for.',
  ],
  owner: {
    name: 'Owner\'s name',
    role: 'Owner and roaster',
    image: 'owner-avatar.jpg',
    alt: 'The owner of Alzar\'s Lechon Haus stuffing a pork belly with lemongrass at an outdoor table.',
  },
};

/* A crew photo. One with `image` is cleared to show. One with `waitsFor`
   shows faces and waits for the owner's consent: `waitsFor` names the
   photo to add to src/assets/images once the owner agrees. */
export interface PersonPhoto {
  image?: string;
  alt: string;
  waitsFor?: string;
  position?: string;
}

/*
 * The consent switch. While false, the crew shows only the two cleared
 * photos, side by side, and no placeholder reaches the page (decided on
 * issue 19, 2026-12-14). Turn it on when the owner consents to the photos
 * with faces: the crew then shows all four tiles.
 */
export const crewConsent = false;

/* Two cleared photos and two that wait for consent. */
export const crew: PersonPhoto[] = [
  {
    image: 'lechon-packed-for-delivery.jpg',
    alt: "Two of the Alzar's family wrapping a whole lechon in yellow paper and cardboard for delivery.",
    position: '50% 40%',
  },
  {
    image: 'lechon-belly-rolls-on-cardboard.jpg',
    alt: 'The crew beside three freshly roasted rolls of lechon belly.',
    position: '50% 45%',
  },
  { alt: 'The family preparing lechon belly for New Year.', waitsFor: 'new-year_lechon-belly-prep_HAS-FACE.jpeg' },
  { alt: 'The crew packing lechon for a fiesta.', waitsFor: 'fiesta_packaging-lechon_HAS-FACES.jpeg' },
];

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
    text: 'Placeholder: how the belly and the whole pig are seasoned and stuffed, and how long they rest before the roast.',
    image: 'lechon-belly-raw-marinated.jpg',
    alt: 'Three raw pork bellies on a table, spread with garlic and spices, each with a bundle of lemongrass.',
    position: '50% 40%',
  },
  {
    id: 'roast',
    label: 'Roast',
    title: 'Hours over the coals',
    text: 'Placeholder: the roast itself, turned by hand on the spit over wood and charcoal until the skin crackles.',
    image: 'lechon-on-spit-over-coals.jpg',
    alt: 'A whole lechon turning on a spit over glowing coals in a block-walled pit, smoke rising behind it.',
  },
  {
    id: 'ready',
    label: 'Ready',
    title: 'Off the spit, glossy and hot',
    text: 'Placeholder: how we know it is done, and what we check before it leaves the pit.',
    image: 'whole-lechon-at-night-event.jpg',
    alt: 'A whole lechon on its spit at an evening celebration, skin shining under the lights.',
  },
  {
    id: 'pack',
    label: 'Pack',
    title: 'Packed for your table',
    text: 'Placeholder: how the order is packed, and how it reaches you in Allen.',
    image: 'whole-lechon-boxed.jpg',
    alt: 'A whole lechon, roasted a deep glossy brown, being laid into a long cardboard box.',
    position: '50% 45%',
  },
];
