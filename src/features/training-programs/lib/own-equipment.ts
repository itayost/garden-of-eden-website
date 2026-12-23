import type { EquipmentKind } from "@/features/workouts/lib/exercise-options";

/**
 * What an online trainee said in the intake that they have (`equipment` in
 * content/online-intake.ts), as the library's equipment kinds. A rack is no
 * kind of its own, and "other" is free text nobody can filter by.
 */
const KINDS_OF: Record<string, readonly EquipmentKind[]> = {
  barbell: ["bb", "plate"],
  dumbbells: ["db"],
  kettlebell: ["kb"],
  bands: ["band"],
  trx: ["trx"],
  box: ["box"],
  cones: ["cone", "ladder"],
  sled: ["sled"],
  bike: ["bike"],
  ham_machine: ["mach"],
};

/** The kinds they have, body weight always among them; null when they named nothing we know. */
export function ownEquipment(answer: unknown): EquipmentKind[] | null {
  if (!Array.isArray(answer)) return null;
  const kinds = answer.flatMap((key) => (typeof key === "string" && Object.hasOwn(KINDS_OF, key) ? KINDS_OF[key] : []));
  return kinds.length > 0 ? ["bw", ...new Set(kinds)] : null;
}
