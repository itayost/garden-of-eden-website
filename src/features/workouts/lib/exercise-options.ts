/**
 * What an exercise can be filed under: the library's categories, how it moves,
 * how hard it is and what it needs. The keys are stored; the database checks
 * them (migration 20261223200000_exercise_library_fields.sql), so a new key
 * needs a migration. Categories are free text and staff may add their own.
 */

export const EXERCISE_CATEGORIES = [
  "חימום ואקטיבציה",
  "ניידות",
  "מהירות ותאוצה",
  "זריזות ושינוי כיוון",
  "פליאומטריקה וקפיצות",
  "הרמות אולימפיות ובליסטיות",
  "כוח פלג גוף תחתון",
  "כוח פלג גוף עליון",
  "ליבה ויציבות",
  "מניעה ושיקום",
  "סבולת וקונדישנינג",
  "שחרור והתאוששות",
] as const;

export const MOVEMENT_PATTERNS = {
  squat: "סקוואט",
  hinge: "ציר ירך",
  lunge: "רגל אחת / לאנג'",
  hpush: "דחיקה אופקית",
  vpush: "דחיקה אנכית",
  hpull: "משיכה אופקית",
  vpull: "משיכה אנכית",
  carry: "נשיאה",
  rot: "סיבוב",
  antirot: "אנטי-סיבוב",
  antiext: "אנטי-אקסטנציה",
  antilat: "אנטי-כפיפה צידית",
  sprint: "ריצה וספרינט",
  cod: "שינוי כיוון",
  jump: "קפיצה",
  land: "נחיתה ובלימה",
  iso: "בידוד",
  mob: "ניידות",
  cardio: "סבולת",
} as const;
export type MovementPattern = keyof typeof MOVEMENT_PATTERNS;
export const MOVEMENT_PATTERN_KEYS = Object.keys(MOVEMENT_PATTERNS) as [MovementPattern, ...MovementPattern[]];

/** The most used first: the form shows the first few and folds the rest. */
export const EQUIPMENT_KINDS = {
  bw: "משקל גוף",
  db: "משקולות יד",
  kb: "קטלבל",
  bb: "מוט",
  band: "גומייה",
  box: "ספסל / קופסה",
  cable: "כבל",
  mach: "מכונה",
  trx: "רצועות TRX",
  mb: "כדור כוח",
  cone: "קונוסים",
  ladder: "סולם זריזות",
  hurdle: "משוכות",
  sled: "מזחלת",
  bar: "מוט מתח",
  roller: "רולר / כדור עיסוי",
  bike: "אופניים",
  rope: "חבל",
  lm: "לנדמיין",
  sb: "כדור פיזיו",
  trap: "טראפ בר",
  plate: "פלטה / שק חול",
  slider: "סליידרים",
} as const;
export type EquipmentKind = keyof typeof EQUIPMENT_KINDS;
export const EQUIPMENT_KIND_KEYS = Object.keys(EQUIPMENT_KINDS) as [EquipmentKind, ...EquipmentKind[]];

export const EXERCISE_LEVELS = { 1: "מתחיל", 2: "בינוני", 3: "מתקדם" } as const;
export type ExerciseLevel = keyof typeof EXERCISE_LEVELS;
export const EXERCISE_LEVEL_KEYS = [1, 2, 3] as const satisfies readonly ExerciseLevel[];

export const isMovementPattern = (value: unknown): value is MovementPattern =>
  typeof value === "string" && Object.hasOwn(MOVEMENT_PATTERNS, value);

export const isEquipmentKind = (value: unknown): value is EquipmentKind =>
  typeof value === "string" && Object.hasOwn(EQUIPMENT_KINDS, value);

export const isExerciseLevel = (value: unknown): value is ExerciseLevel =>
  value === 1 || value === 2 || value === 3;

/** The kinds in words, in the list's order: "משקולות יד, קטלבל". Empty when none is set. */
export function equipmentKindsText(kinds: readonly EquipmentKind[]): string {
  return EQUIPMENT_KIND_KEYS.filter((key) => kinds.includes(key))
    .map((key) => EQUIPMENT_KINDS[key])
    .join(", ");
}

/** What a player can look at for help: the video, the written instructions, both or neither. */
export function guidanceText({ videoUrl, cuesHe }: { videoUrl: string | null; cuesHe: string | null }): string {
  if (videoUrl && cuesHe) return "סרטון והוראות";
  if (videoUrl) return "סרטון";
  return cuesHe ? "הוראות" : "אין";
}

/**
 * The categories to offer: the library's own twelve in their order, then what
 * staff added, by name.
 */
export function orderCategories(inUse: readonly string[]): string[] {
  const own = new Set<string>(EXERCISE_CATEGORIES);
  const added = [...new Set(inUse)].filter((name) => !own.has(name)).sort();
  return [...EXERCISE_CATEGORIES, ...added];
}

/**
 * A search as PostgREST may have it: the characters that split or group an
 * `or` filter and the LIKE wildcards become spaces, so "chest (cable)" cannot
 * turn into a filter that fails.
 */
export function searchTerm(search: string): string {
  return search.replace(/[,()%_*\\"]/g, " ").replace(/\s+/g, " ").trim();
}
