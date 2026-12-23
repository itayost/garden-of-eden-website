import { cn } from "@/lib/utils";
import type { BuilderBlock } from "@/lib/workouts/builder-blocks";
import { BALANCE_SIDES, balanceGaps, weekBalance, type BalanceSide } from "@/lib/workouts/week-balance";

/** How the week's strength work splits, in sets; coloured only when a side falls behind. Nothing while there is none. */
export function BalanceLine({ blocks }: { blocks: readonly BuilderBlock[] }) {
  const balance = weekBalance(blocks);
  if (Object.values(balance).every((sets) => sets === 0)) return null;
  const gaps = balanceGaps(balance);
  const short = (sides: readonly BalanceSide[]) => sides.some((side) => gaps.includes(side));
  const pair = (one: BalanceSide, other: BalanceSide) => (
    <span className={cn("tabular-nums", short([one, other]) && "font-bold text-attention-ink")}>
      {BALANCE_SIDES[one].label} {balance[one]} סטים, {BALANCE_SIDES[other].label} {balance[other]}
    </span>
  );
  return (
    <section
      aria-label="איזון השבוע"
      className={cn(
        "flex flex-wrap items-baseline gap-x-5 gap-y-1 rounded-2xl border px-4 py-2.5 text-sm",
        gaps.length > 0 ? "border-attention-border bg-attention" : "border-forest/10 bg-card",
      )}
    >
      <h2 className="font-bold">איזון השבוע</h2>
      {pair("push", "pull")}
      {pair("knee", "hip")}
      {gaps.length > 0 && (
        <span className="text-attention-ink">כדאי להוסיף {gaps.map((side) => `תרגיל ${BALANCE_SIDES[side].label}`).join(" ו")}</span>
      )}
    </section>
  );
}
