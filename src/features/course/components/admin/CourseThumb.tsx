import { GraduationCap } from "lucide-react";
import { cn } from "@/lib/utils";

/** The course's cover, or the academy's green where there is none. */
export function CourseThumb({ coverUrl, className }: { coverUrl: string | null; className?: string }) {
  return (
    <div className={cn("grid shrink-0 place-items-center overflow-hidden rounded-xl bg-forest text-brand-lime", className)}>
      {coverUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={coverUrl} alt="" className="size-full object-cover" />
      ) : (
        <GraduationCap className="size-8" aria-hidden="true" />
      )}
    </div>
  );
}
