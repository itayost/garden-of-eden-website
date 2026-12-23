/**
 * The staff lists' shared shape: one white card, a table on a computer and
 * rows on a phone, a hairline between people.
 */
export const LIST_CARD_CLASS = "overflow-hidden rounded-2xl border border-forest/10 bg-card";

/** On a list's `<Table>`: roomy rows, quiet column names, no hover wash on the header. */
export const LIST_TABLE_CLASS =
  "text-[14.5px] [&_td]:h-[58px] [&_td]:px-3 [&_th]:h-11 [&_th]:px-3 [&_th]:text-[13px] [&_th]:font-medium [&_th]:text-muted-foreground [&_thead_tr]:hover:bg-transparent [&_td:first-child]:ps-4 [&_th:first-child]:ps-4 [&_td:last-child]:pe-4 [&_tr]:border-forest/10";

/** What a list says when it has nothing to show. */
export const LIST_EMPTY_CLASS = "px-4 py-12 text-center text-sm text-muted-foreground";

/** A row's one button: the same width down the column. */
export const ROW_BUTTON_CLASS = "h-11 min-w-[104px] rounded-xl font-bold lg:h-10";
