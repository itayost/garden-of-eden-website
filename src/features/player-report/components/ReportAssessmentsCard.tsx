import { ChangeText } from "@/features/player-assessments/components/ChangeText";
import { measuredValue, shownValue, type CompareRow } from "@/features/player-assessments/lib/compare-sections";
import { DayNumber, PlayerCard } from "@/features/player-page/components/PlayerCard";
import { shortDateYear } from "@/lib/utils/iso-date";
import type { PlayerAssessment } from "@/types/assessment";
import { measuredSections } from "../lib/utils/measured-sections";

interface Pair {
  latest: PlayerAssessment;
  previous: PlayerAssessment | null;
}

/** The two assessments the file compares: only tests that were done, and how each moved. */
export function ReportAssessmentsCard({ assessments }: { assessments: readonly PlayerAssessment[] }) {
  const [latest, previous = null] = assessments;
  if (!latest) {
    return (
      <section data-testid="report-assessments">
        <PlayerCard title="מבדקים">
          <p className="text-sm text-muted-foreground">אין מבדקים עדיין. הקובץ יצא בלי הטבלה והגרפים.</p>
        </PlayerCard>
      </section>
    );
  }

  const pair = { latest, previous };
  const { sections, hidden } = measuredSections(latest, previous);
  return (
    <section data-testid="report-assessments">
      <PlayerCard
        title="מבדקים"
        subtitle={
          <span className="lg:hidden">
            {shortDateYear(latest.assessment_date)}
            {previous && ` מול ${shortDateYear(previous.assessment_date)}`}
          </span>
        }
      >
        <table className="hidden w-full text-[14.5px] lg:table">
          <thead>
            <tr className="border-b border-forest/10 text-start text-[13px] text-muted-foreground">
              <th scope="col" colSpan={2} className="py-2 text-start font-medium">
                מבדק
              </th>
              <th scope="col" className="px-3 py-2 text-start text-foreground">
                <DayNumber>{shortDateYear(latest.assessment_date)}</DayNumber>
              </th>
              {previous && (
                <>
                  <th scope="col" className="px-3 py-2 text-start font-normal">
                    <DayNumber>{shortDateYear(previous.assessment_date)}</DayNumber>
                  </th>
                  <th scope="col" className="px-3 py-2 text-start font-medium">
                    שינוי
                  </th>
                </>
              )}
            </tr>
          </thead>
          {sections.map((section) => (
            <tbody key={section.title} className="border-b border-forest/10 last:border-0">
              {section.rows.map((row, i) => (
                <tr key={row.field}>
                  {i === 0 && (
                    <th scope="rowgroup" rowSpan={section.rows.length} className="w-28 py-2 pe-3 text-start align-top font-bold">
                      {section.title}
                    </th>
                  )}
                  <th scope="row" className="py-2 text-start font-normal">
                    <TestName row={row} />
                  </th>
                  <td className="px-3 py-2 font-bold tabular-nums">{shownValue(latest, row.field) ?? "-"}</td>
                  {previous && (
                    <>
                      <td className="px-3 py-2 tabular-nums text-muted-foreground">
                        {shownValue(previous, row.field) ?? "לא נמדד"}
                      </td>
                      <td className="px-3 py-2">
                        <Change {...pair} row={row} />
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          ))}
        </table>

        <div className="space-y-4 lg:hidden">
          {sections.map((section) => (
            <section key={section.title}>
              <h3 className="border-b border-forest/10 pb-1.5 text-sm font-bold">{section.title}</h3>
              <dl className="divide-y divide-forest/10">
                {section.rows.map((row) => (
                  <div key={row.field} className="flex items-center gap-2 py-2 text-[14.5px]">
                    <dt className="flex-1">
                      <TestName row={row} />
                    </dt>
                    <dd className="contents">
                      {previous && <Change {...pair} row={row} />}
                      <span className="min-w-12 text-end font-bold tabular-nums">{shownValue(latest, row.field) ?? "-"}</span>
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>

        {hidden > 0 && (
          <p className="text-[13.5px] text-muted-foreground">
            {hidden === 1 ? "מבדק אחד" : `${hidden} מבדקים`} בלי ערך {previous ? "בשני התאריכים" : ""} לא{" "}
            {hidden === 1 ? "מוצג" : "מוצגים"}, גם לא בקובץ.
          </p>
        )}
      </PlayerCard>
    </section>
  );
}

function TestName({ row }: { row: CompareRow }) {
  return (
    <>
      {row.label} {row.unit && <span className="text-[13px] text-muted-foreground">{row.unit}</span>}
    </>
  );
}

function Change({ latest, previous, row }: Pair & { row: CompareRow }) {
  const now = measuredValue(latest, row.field);
  const before = previous && measuredValue(previous, row.field);
  if (now !== null && before === null) {
    return <span className="whitespace-nowrap text-[13.5px] text-muted-foreground">נמדד לראשונה</span>;
  }
  return <ChangeText field={row.field} before={before} now={now} />;
}
