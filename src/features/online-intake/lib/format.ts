import { WEEK_ACTIVITY_OPTIONS, WEEK_DAYS_HE } from "../../../../content/online-intake";
import { formatIsoDay } from "@/lib/utils/date";
import type { AnswerValue, InjuryRow, IntakeOption, IntakeQuestion, RateRow, WeekDay } from "./types";

const labelOf = (options: readonly IntakeOption[], value: string) => options.find((o) => o.value === value)?.label ?? value;
const YES_NO: Readonly<Record<string, string>> = { yes: "כן", no: "לא" };
const joinNonEmpty = (parts: readonly (string | null | undefined)[], sep: string) =>
  parts.filter((p): p is string => typeof p === "string" && p.trim() !== "").join(sep);

/**
 * An answer as staff read it on the trainee page: lines of plain Hebrew, or
 * an empty list when there is nothing to show. Pure, so the card renders text
 * only and the stored JSON never reaches the page as markup.
 */
export function answerLines(question: IntakeQuestion, value: AnswerValue | undefined): string[] {
  if (value === undefined || value === "") return [];
  switch (question.kind) {
    case "text":
    case "long":
      return [String(value)];
    case "date":
      return [formatIsoDay(String(value))];
    case "number":
      return [joinNonEmpty([String(value), question.unit], " ")];
    case "scale":
      return [`${value} מתוך ${question.max}`];
    case "yesno":
      return [YES_NO[value as string] ?? String(value)];
    case "single":
      return [labelOf(question.options, value as string)];
    case "multi": {
      const picks = value as readonly string[];
      return picks.length ? [picks.map((v) => labelOf(question.options, v)).join(", ")] : [];
    }
    case "rank":
      return (value as readonly string[]).map((v, i) => `${i + 1}. ${labelOf(question.options, v)}`);
    case "rate": {
      const rows = value as Readonly<Record<string, RateRow>>;
      return question.rows
        .filter((row) => rows[row.value]?.score != null)
        .map((row) => joinNonEmpty([`${row.label}: ${rows[row.value].score}`, rows[row.value].note], " · "));
    }
    case "week":
      return (value as readonly WeekDay[]).flatMap((day, i) =>
        day.what === ""
          ? []
          : [
              joinNonEmpty(
                [
                  `${WEEK_DAYS_HE[i]}: ${labelOf(WEEK_ACTIVITY_OPTIONS, day.what)}`,
                  day.minutes != null ? `${day.minutes} דק׳` : null,
                  day.intensity != null ? `עצימות ${day.intensity}` : null,
                ],
                " · ",
              ),
            ],
      );
    case "injuries":
      return (value as readonly InjuryRow[]).map((row) =>
        joinNonEmpty([row.what, row.side, row.when, row.timeOut && `בחוץ ${row.timeOut}`, row.treatment, row.fullyBack && `חזר לגמרי: ${row.fullyBack}`], " · "),
      );
  }
}
