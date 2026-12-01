import "server-only";

import { isPelecardConfigured } from "./pelecard";

/**
 * Whether an Admin may type a parent's card on Pelecard's page instead of
 * sending a Payment link. Off until STAFF_CARD_ENTRY=on: the terminal was
 * approved for parents paying on the site, and a card typed for the parent
 * on the phone is a telephone transaction Pelecard must allow first.
 */
export function staffCardEntryOpen(): boolean {
  return isPelecardConfigured() && process.env.STAFF_CARD_ENTRY?.trim() === "on";
}
