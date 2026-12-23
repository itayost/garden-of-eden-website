/**
 * The staff book screen's list rules: searching the whole book, counting a
 * parameter's drills in words and moving one entry in a list. Pure.
 */

/** A parameter found by the search, with the category it sits in. */
export interface FoundParameter<P> {
  parameter: P;
  categoryId: string;
  categoryName: string;
}

interface SearchableCategory<P> {
  id: string;
  nameHe: string;
  parameters: readonly P[];
}

/** Every parameter whose name or number matches, across all categories in the book's order. */
export function searchBook<P extends { nameHe: string; number: number | null }>(
  categories: readonly SearchableCategory<P>[],
  text: string,
): FoundParameter<P>[] {
  const term = text.trim().toLowerCase();
  if (!term) return [];
  return categories.flatMap((category) =>
    category.parameters
      .filter((parameter) => parameter.nameHe.toLowerCase().includes(term) || String(parameter.number ?? "") === term)
      .map((parameter) => ({ parameter, categoryId: category.id, categoryName: category.nameHe })),
  );
}

/** "תרגיל אחד", "4 תרגילים"; none is said apart, as the thing to fix. */
export function drillCountLabel(count: number): string | null {
  if (count === 0) return null;
  return count === 1 ? "תרגיל אחד" : `${count} תרגילים`;
}

export const parameterCountLabel = (count: number): string =>
  count === 0 ? "אין פרמטרים" : count === 1 ? "פרמטר אחד" : `${count} פרמטרים`;

/** The list with the entry at `index` moved one place; unchanged past either end. */
export function moveOne<T>(list: readonly T[], index: number, step: -1 | 1): T[] {
  const target = index + step;
  if (index < 0 || index >= list.length || target < 0 || target >= list.length) return [...list];
  return list.map((entry, i) => (i === index ? list[target] : i === target ? list[index] : entry));
}
