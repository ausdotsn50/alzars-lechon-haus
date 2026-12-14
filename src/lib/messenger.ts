import site from '../data/site.json';
import type { OrderMessageKey, Product, Size } from './types';

/**
 * Builds a Messenger Link, with its Order Message in ?text=.
 *
 * SPEC.md §4: an Order Message in ?text= is not reliably honoured across
 * Messenger clients. When it is dropped the customer still lands in the right chat,
 * which is a working outcome — so nothing in the UI may depend on the
 * Order Message arriving. Button labels must stand on their own.
 */
export function messengerUrl(text?: string): string {
  if (!text) return site.contact.messengerBase;
  return `${site.contact.messengerBase}?text=${encodeURIComponent(text)}`;
}

/** Messenger Link for one of the Order Messages in site.json. */
export function messengerFor(key: OrderMessageKey): string {
  return messengerUrl(site.orderMessages[key]);
}

/** Link for a specific size: names the product and size, with bracketed
 *  placeholders for the date and address that the customer overwrites in
 *  Messenger before sending (the owner needs both to confirm). */
export function messengerForSize(product: Product, size: Size): string {
  return messengerUrl(
    [
      `Hi ${site.name}! I'd like to order:`,
      `• ${product.name}, ${size.weightLabel} (${size.servesLabel})`,
      '',
      'Date: [date needed]',
      `Delivery address: [barangay, ${site.location.locality}]`,
      '',
      'Is this date available?',
    ].join('\n')
  );
}

