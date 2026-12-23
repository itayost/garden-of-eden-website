/** The distinct values, in first-seen order. */
export function unique<T>(values: readonly T[]): T[] {
  return [...new Set(values)];
}

/**
 * Items under their key, in the order given. The built-in grouping helpers are
 * missing on Node 20 (CI), so this stands in for them. The map and its lists
 * are built here and handed out finished; the input is not touched. Linear:
 * each item is appended once, never by copying its group.
 */
export function groupBy<T>(items: readonly T[], keyOf: (item: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const key = keyOf(item);
    const group = groups.get(key);
    if (group === undefined) groups.set(key, [item]);
    else group.push(item);
  }
  return groups;
}

/** How many times each key appears. */
export function countBy(keys: readonly string[]): Map<string, number> {
  return new Map([...groupBy(keys, (key) => key)].map(([key, same]) => [key, same.length]));
}
