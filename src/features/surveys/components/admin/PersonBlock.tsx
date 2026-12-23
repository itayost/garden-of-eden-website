import { branchYearText, displayName } from "../../lib/results-view";

interface PersonBlockProps {
  fullName: string;
  branchNames: readonly string[];
  birthYear: number | null;
}

/** A Trainee as the results show them: the name, and "branch · year" under it. */
export function PersonBlock({ fullName, branchNames, birthYear }: PersonBlockProps) {
  const detail = branchYearText(branchNames, birthYear);
  return (
    <span className="block min-w-0 text-start leading-snug">
      <span className="block break-words font-semibold">{displayName(fullName)}</span>
      {detail !== "" && <span className="block text-[13px] font-normal text-muted-foreground">{detail}</span>}
    </span>
  );
}
