import { cn } from "@/lib/utils";

/** The numbered lines of one part of the protocol; large where it is read in a hurry. */
export function ProtocolSteps({ items, large = false }: { items: readonly string[]; large?: boolean }) {
  return (
    <ol className={cn("mt-3", large ? "space-y-3 text-lg leading-snug" : "space-y-2 text-[15px] leading-normal")}>
      {items.map((item, index) => (
        <li key={item} className="flex gap-3">
          <span aria-hidden="true" className="w-5 shrink-0 font-semibold tabular-nums text-muted-foreground">
            {index + 1}
          </span>
          <span className="min-w-0">{item}</span>
        </li>
      ))}
    </ol>
  );
}
