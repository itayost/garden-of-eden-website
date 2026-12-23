let made = 0;

/** A key no row or block on the screen has. Client only: never call it while rendering. */
export const freshKey = (): string => `new-${Date.now()}-${(made += 1)}`;
