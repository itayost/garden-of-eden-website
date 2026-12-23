"use client";

import { Fragment, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DayNumber } from "@/features/player-page/components/PlayerCard";
import { cn } from "@/lib/utils";
import { shortDateIn } from "@/lib/utils/iso-date";
import { getAssessmentCompleteness, type PlayerAssessment } from "@/types/assessment";
import { COMPARE_SECTIONS, measuredValue, shownValue } from "../lib/compare-sections";
import { AssessmentMenu } from "./AssessmentMenu";
import { ChangeText } from "./ChangeText";

/** Assessments the table opens with; the older ones wait behind a button. */
const COLUMNS_AT_ONCE = 3;

interface CompareCardProps {
  /** Newest first, at least one. */
  assessments: readonly PlayerAssessment[];
  today: string;
  canDelete: boolean;
}

/** Every test of the trainee side by side, and how the last one moved. */
export function CompareCard(props: CompareCardProps) {
  return (
    <Card className="gap-0 overflow-hidden p-0">
      <CompareTable {...props} />
      <ComparePair {...props} />
    </Card>
  );
}

/** On a computer: a column per assessment, the change beside the newest. */
function CompareTable({ assessments, today, canDelete }: CompareCardProps) {
  const [all, setAll] = useState(false);
  const shown = all ? assessments : assessments.slice(0, COLUMNS_AT_ONCE);
  const [newest, previous] = assessments;
  const columns = 1 + shown.length + (previous ? 1 : 0);
  const older = assessments.length - COLUMNS_AT_ONCE;

  return (
    <div className="hidden lg:block">
      <div className="overflow-x-auto">
        <table className="w-full text-[14.5px]">
          <thead>
            <tr className="border-b border-forest/10 align-top">
              <th scope="col" className="sticky start-0 z-10 bg-card px-4 py-3.5 text-start text-[13px] font-medium text-muted-foreground">
                מדד
              </th>
              {shown.map((assessment, i) => (
                <Fragment key={assessment.id}>
                  <th scope="col" className="whitespace-nowrap px-3 py-2 text-start font-normal">
                    <span className="flex items-center gap-1">
                      <DayNumber>{shortDateIn(assessment.assessment_date, today)}</DayNumber>
                      <AssessmentMenu assessment={assessment} canDelete={canDelete} />
                    </span>
                    <Completeness assessment={assessment} />
                  </th>
                  {i === 0 && previous && (
                    <th scope="col" className="px-3 py-3.5 text-start text-[13px] font-medium text-muted-foreground">
                      שינוי
                    </th>
                  )}
                </Fragment>
              ))}
            </tr>
          </thead>
          {COMPARE_SECTIONS.map((section) => (
            <tbody key={section.title}>
              <tr>
                <th colSpan={columns} scope="colgroup" className="px-4 pb-1.5 pt-4 text-start text-sm font-bold">
                  <span className="sticky start-4">{section.title}</span>
                </th>
              </tr>
              {section.rows.map(({ field, label, unit }, i) => (
                <tr key={field} className={cn(i > 0 && "border-t border-forest/10")}>
                  <th scope="row" className="sticky start-0 z-10 bg-card px-4 py-2 text-start font-normal">
                    {label} <Unit>{unit}</Unit>
                  </th>
                  {shown.map((assessment, column) => (
                    <Fragment key={assessment.id}>
                      <td
                        className={cn(
                          "whitespace-nowrap px-3 py-2 tabular-nums",
                          column === 0 ? "font-bold" : "text-muted-foreground",
                        )}
                      >
                        {shownValue(assessment, field) ?? "-"}
                      </td>
                      {column === 0 && previous && (
                        <td className="px-3 py-2">
                          <ChangeText
                            field={field}
                            before={measuredValue(previous, field)}
                            now={measuredValue(newest, field)}
                          />
                        </td>
                      )}
                    </Fragment>
                  ))}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
      {older > 0 && (
        <div className="border-t border-forest/10 p-3.5">
          <Button type="button" variant="outline" className="h-10 rounded-xl font-bold" onClick={() => setAll(!all)}>
            {all ? "רק האחרונים" : `מבדקים קודמים (${older})`}
          </Button>
        </div>
      )}
    </div>
  );
}

/** On a phone: one assessment against another, both picked by date. */
function ComparePair({ assessments, today, canDelete }: CompareCardProps) {
  const [shownId, setShownId] = useState(assessments[0].id);
  const [againstId, setAgainstId] = useState<string | null>(null);
  // A deleted assessment falls back to the newest.
  const shown = assessments.find((a) => a.id === shownId) ?? assessments[0];
  const others = assessments.filter((a) => a.id !== shown.id);
  const before = assessments[assessments.indexOf(shown) + 1] ?? others[0];
  const against = others.find((a) => a.id === againstId) ?? before;

  return (
    <div className="p-4 lg:hidden">
      <h2 className="text-[17px] font-bold">{against ? "השוואת מבדקים" : "המבדק"}</h2>
      <div className="mt-2.5 flex items-center gap-2">
        <DatePick label="מבדק" options={assessments} value={shown.id} onPick={setShownId} today={today} />
        {against && (
          <>
            <span className="text-sm text-muted-foreground">מול</span>
            <DatePick label="מבדק להשוואה" options={others} value={against.id} onPick={setAgainstId} today={today} />
          </>
        )}
        <span className="ms-auto">
          <AssessmentMenu assessment={shown} canDelete={canDelete} />
        </span>
      </div>
      <div className="mt-1.5">
        <Completeness assessment={shown} />
      </div>
      {COMPARE_SECTIONS.map((section) => (
        <section key={section.title} className="mt-4">
          <h3 className="border-b border-forest/10 pb-1.5 text-sm font-bold">{section.title}</h3>
          <dl className="divide-y divide-forest/10">
            {section.rows.map(({ field, label, unit }) => (
              <div key={field} className="flex items-center gap-2 py-2 text-[14.5px]">
                <dt className="flex-1">
                  {label} <Unit>{unit}</Unit>
                </dt>
                <dd className="contents">
                  {against && (
                    <ChangeText field={field} before={measuredValue(against, field)} now={measuredValue(shown, field)} />
                  )}
                  <span className="min-w-12 text-end font-bold tabular-nums">{shownValue(shown, field) ?? "-"}</span>
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}

export function DatePick({
  label,
  options,
  value,
  onPick,
  today,
}: {
  label: string;
  options: readonly PlayerAssessment[];
  value: string;
  onPick: (id: string) => void;
  today: string;
}) {
  return (
    <Select dir="rtl" value={value} onValueChange={onPick}>
      <SelectTrigger
        aria-label={label}
        className="min-w-24 rounded-xl border-forest/15 bg-card shadow-none data-[size=default]:h-11 lg:data-[size=default]:h-9"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((assessment) => (
          <SelectItem key={assessment.id} value={assessment.id}>
            {shortDateIn(assessment.assessment_date, today)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function Unit({ children }: { children: string | undefined }) {
  return children ? <span className="text-[13px] text-muted-foreground">{children}</span> : null;
}

function Completeness({ assessment }: { assessment: PlayerAssessment }) {
  const percent = getAssessmentCompleteness(assessment);
  if (percent === 100) return <span className="text-[13px] text-muted-foreground">100% מלא</span>;
  return (
    <Link
      href={`/admin/assessments/${assessment.user_id}/${assessment.id}/edit`}
      className="text-[13px] font-bold text-attention-ink underline-offset-4 hover:underline"
    >
      {percent}%, להשלים
    </Link>
  );
}
