import Link from "next/link";

import { Card } from "@/components/ui/card";
import { CARD_LINK_CLASS } from "@/features/player-page/components/PlayerCard";
import type { PersonRow } from "../../lib/report";
import { branchYearText, displayName } from "../../lib/results-view";

const SHOWN = 3;

/** The Trainees worth a reminder: saw the Survey and did not answer, the latest first. */
export function SeenNotAnsweredCard({ people, allHref }: { people: readonly PersonRow[]; allHref: string }) {
  if (people.length === 0) return null;
  return (
    <Card className="gap-1 p-4 lg:p-5">
      <h2 className="font-bold">ראו ולא ענו</h2>
      <ul className="divide-y divide-forest/10">
        {people.slice(0, SHOWN).map((person) => (
          <li key={person.profileId} className="py-2.5 leading-snug">
            <Link href={`/admin/users/${person.profileId}`} className="font-semibold underline-offset-4 hover:underline">
              {displayName(person.fullName)}
            </Link>
            <span className="block text-[13px] text-muted-foreground">
              {branchYearText(person.branchNames, person.birthYear)}
            </span>
          </li>
        ))}
      </ul>
      {people.length > SHOWN && (
        <Link href={allHref} className={CARD_LINK_CLASS}>
          כל ה-{people.length}
        </Link>
      )}
    </Card>
  );
}
