import type { BranchOption } from "@/types/branches";

/** Resolves ids to Hebrew names in the order given; unknown ids are dropped. */
export function branchNamesFor(
  branchIds: readonly string[],
  branches: readonly BranchOption[],
): string[] {
  const byId = new Map(branches.map((b) => [b.id, b.nameHe]));
  return branchIds.flatMap((id) => {
    const name = byId.get(id);
    return name ? [name] : [];
  });
}
