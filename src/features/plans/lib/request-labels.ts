/**
 * The purchase request's wording, the same on every screen. Kept out of the
 * client button's module: a server component that reads a constant from a
 * "use client" file gets a client reference, not the strings, so the button
 * rendered with no label.
 */
export const REQUEST_LABELS = {
  buy: "בקשה מההורה לקנות מסלול",
  renew: "בקשה מההורה לחדש",
  renewEarly: "בקשה מההורה לחידוש מוקדם",
} as const;
