/** The trainee page's tabs, in order. The overview is the page's own address. */
export const PLAYER_TABS = [
  { key: "overview", label: "סקירה" },
  { key: "trainings", label: "אימונים" },
  { key: "plans", label: "מסלולים ותשלומים" },
  { key: "notes", label: "הערות ותקשורת" },
  { key: "details", label: "פרטים אישיים" },
  { key: "access", label: "גישה ופעילות" },
] as const;

export type PlayerTabKey = (typeof PLAYER_TABS)[number]["key"];

/** The tab a `?tab=` value names; anything else is the overview. */
export function playerTabFrom(value: string | readonly string[] | null | undefined): PlayerTabKey {
  return PLAYER_TABS.find((tab) => tab.key === value)?.key ?? "overview";
}

/** The query string that opens a tab, keeping the address's other parameters. */
export function playerTabSearch(search: string, tab: PlayerTabKey): string {
  const params = new URLSearchParams(search);
  if (tab === "overview") params.delete("tab");
  else params.set("tab", tab);
  const query = params.toString();
  return query ? `?${query}` : "";
}
