/*
 * PROTOTYPE (prototype/contact, never merged). Issue 9.
 * What the Contact page shows, as "What goes on each page" (issue 4)
 * decided: the main Messenger Link (the `order` Order Message), the phone
 * number and the Facebook page; the GCash block (confirm first, the QR, the
 * masked account name, the scan note, the fee note); the delivery area with
 * the note for places outside Allen, and the lead time; the ordering FAQ
 * entries. Not here: the draft deposit policy, a map, a street address,
 * the how-to-order steps. All text comes from site.json and faq.json, or
 * is marked placeholder.
 */
import site from '../../data/site.json';
import faq from '../../data/faq.json';
import { messengerFor } from '../../lib/messenger';

export const banner = {
  eyebrow: 'Contact',
  title: 'Talk to us',
  text: 'Placeholder: message us to order, ask a question or check a date.',
};

export const messenger = messengerFor('order');
export const contact = site.contact;
export const ordering = site.ordering;
export const delivery = site.delivery;
export const payment = site.payment;

/** PROTOTYPE: the owner has not sent the QR yet. */
export const qr = { src: '/gcash-qr-placeholder.svg', width: 600, height: 600 };

/** Approved ordering entries only; blocked ones join once answered. */
export const orderingFaq = ['lead-time', 'delivery-area', 'payment']
  .map((id) => faq.items.find((f) => f.id === id)!)
  .filter((f) => f.status === 'approved');
