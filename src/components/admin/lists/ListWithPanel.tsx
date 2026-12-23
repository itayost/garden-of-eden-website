import type { ReactNode, Ref } from "react";
import { cn } from "@/lib/utils";

/**
 * A list, and beside it the form or record of its open entry: a column on a
 * computer, in the list's place on a phone.
 */
export function ListWithPanel({
  list,
  panel,
  panelRef,
  wide = false,
}: {
  list: ReactNode;
  /** Null while nothing is open. */
  panel: ReactNode;
  panelRef?: Ref<HTMLDivElement>;
  /** For a form with fields side by side. */
  wide?: boolean;
}) {
  return (
    <div
      className={cn(
        "items-start gap-5",
        panel &&
          (wide
            ? "lg:grid lg:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_460px]"
            : "lg:grid lg:grid-cols-[minmax(0,1fr)_330px] xl:grid-cols-[minmax(0,1fr)_380px]"),
      )}
    >
      <div className={cn("min-w-0", panel && "max-lg:hidden")}>{list}</div>
      {panel && (
        <div ref={panelRef} className="min-w-0 scroll-mt-20 lg:sticky lg:top-20">
          {panel}
        </div>
      )}
    </div>
  );
}
