import { shortDateYear } from "@/lib/utils/iso-date";
import type { FormKind, FormRows } from "./kinds";
import { choiceLabel } from "./labels";

/** One part of a list row's second line. */
export interface RowLine {
  text: string;
  /** attention: health; strong: worth a look; quiet: the rest. */
  tone: "attention" | "strong" | "quiet";
}

export interface ViewField {
  label: string;
  /** Null when the trainee left it empty. */
  value: string | null;
  /** Free text, which takes the whole row. */
  wide?: boolean;
}

/** A trainee's form as the staff screens show it: a row of the list, and the open form. */
export interface FormView {
  id: string;
  userId: string;
  name: string;
  submittedAt: string | null;
  age: number | null;
  lines: RowLine[];
  /** Health matters, shown before anything else. */
  alerts: { title: string; text: string }[];
  sections: { title: string; fields: ViewField[] }[];
}

const NO_INJURY = new Set(["אין", "לא", "ללא", "כלום", "אין פציעה", "אין פציעות", "לא היה", "לא היו", "no", "none"]);

/** What was written about an injury; null when it says there is none. */
export function injuryText(value: string | null | undefined): string | null {
  const text = value?.trim() ?? "";
  const bare = text.replace(/[\s.,!'"׳״-]+$/u, "").toLowerCase();
  return bare === "" || NO_INJURY.has(bare) ? null : text;
}

function ageOn(birthdate: string | null, today: string): number | null {
  if (!birthdate) return null;
  const years = Number(today.slice(0, 4)) - Number(birthdate.slice(0, 4));
  return today.slice(5) < birthdate.slice(5, 10) ? years - 1 : years;
}

const yesNo = (value: boolean | null) => (value === null ? null : value ? "כן" : "לא");
const outOfTen = (value: number | null) => (value === null ? null : `${value} מתוך 10`);
const present = <T>(items: (T | null | false)[]): T[] => items.filter((item): item is T => item !== null && item !== false);

type Body = Omit<FormView, "id" | "userId" | "submittedAt">;

function preWorkout(form: FormRows["pre-workout"]): Body {
  const injury = injuryText(form.recent_injury);
  const nutrition = choiceLabel("nutritionStatus", form.nutrition_status);
  return {
    name: form.full_name,
    age: form.age,
    lines: present<RowLine>([
      injury !== null && { text: injury, tone: "attention" },
      form.sleep_hours === "4-6" && { text: `שינה: ${choiceLabel("sleepHours", "4-6")}`, tone: "strong" },
      form.nutrition_status === "no_energy" && { text: "תזונה: אין אנרגיה", tone: "strong" },
      form.nutrition_status === "insufficient" && { text: "תזונה: לא מספיק", tone: "strong" },
    ]),
    alerts: injury ? [{ title: "פציעה אחרונה", text: injury }] : [],
    sections: [
      {
        title: "לפני האימון",
        fields: present<ViewField>([
          { label: "שעות שינה", value: choiceLabel("sleepHours", form.sleep_hours) },
          { label: "מצב תזונתי", value: nutrition },
          { label: "צבע שתן", value: choiceLabel("urineColor", form.urine_color) },
          { label: "אימון קבוצתי", value: choiceLabel("groupTraining", form.group_training) },
          injury === null && { label: "פציעה אחרונה", value: form.recent_injury },
        ]),
      },
      {
        title: "משחקים ושיפור",
        fields: [
          { label: "משחק אחרון", value: form.last_game, wide: true },
          { label: "משחק הבא", value: choiceLabel("nextMatch", form.next_match) },
          { label: "מה רוצה לשפר", value: form.improvements_desired, wide: true },
        ],
      },
    ],
  };
}

function postWorkout(form: FormRows["post-workout"]): Body {
  const { difficulty_level: hard, satisfaction_level: happy } = form;
  const coach = form.trainer?.full_name ?? null;
  const scores = present([
    hard !== null && `קושי ${hard}`,
    happy !== null && `שביעות רצון ${happy}`,
  ]).join(", ");
  const rough = (hard !== null && hard >= 8) || (happy !== null && happy < 5);
  return {
    name: form.full_name,
    age: null,
    lines: present<RowLine>([
      coach !== null && { text: coach, tone: "quiet" },
      scores !== "" && { text: scores, tone: rough ? "strong" : "quiet" },
      Boolean(form.comments) && { text: `״${form.comments}״`, tone: rough ? "strong" : "quiet" },
    ]),
    alerts: [],
    sections: [
      {
        title: "האימון",
        fields: [
          { label: "תאריך האימון", value: form.training_date ? shortDateYear(form.training_date.slice(0, 10)) : null },
          { label: "מאמן", value: coach },
          { label: "רמת קושי", value: outOfTen(hard) },
          { label: "שביעות רצון", value: outOfTen(happy) },
          { label: "כמה זמן התאמן", value: form.duration_minutes === null ? null : `${form.duration_minutes} דקות` },
          { label: "הערות", value: form.comments, wide: true },
          { label: "פרטי קשר", value: form.contact_info },
        ],
      },
    ],
  };
}

function nutrition(form: FormRows["nutrition"], today: string): Body {
  const allergy = form.allergies ? form.allergies_details || "יש, בלי פירוט" : null;
  const illness = form.chronic_conditions ? form.conditions_details || "יש, בלי פירוט" : null;
  const size = present([
    Boolean(form.weight) && `${form.weight} ק"ג`,
    Boolean(form.height) && `${form.height} ס"מ`,
  ]).join(", ");
  return {
    name: form.profile?.full_name || "ללא שם",
    age: ageOn(form.profile?.birthdate ?? null, today),
    lines: present<RowLine>([
      size !== "" && { text: size, tone: "quiet" },
      allergy !== null && { text: `אלרגיה: ${allergy}`, tone: "attention" },
      illness !== null && { text: `מחלה כרונית: ${illness}`, tone: "attention" },
    ]),
    alerts: present([
      allergy !== null && { title: "אלרגיות", text: allergy },
      illness !== null && { title: "מחלות כרוניות", text: illness },
    ]),
    sections: [
      {
        title: "מדדים",
        fields: [
          { label: "משקל", value: form.weight ? `${form.weight} ק"ג` : null },
          { label: "גובה", value: form.height ? `${form.height} ס"מ` : null },
          { label: "שנים בספורט תחרותי", value: choiceLabel("yearsCompetitive", form.years_competitive) },
        ],
      },
      {
        title: "בריאות וייעוץ",
        fields: present<ViewField>([
          allergy === null && { label: "אלרגיות", value: form.allergies === null ? null : "אין" },
          illness === null && { label: "מחלות כרוניות", value: form.chronic_conditions === null ? null : "אין" },
          { label: "תרופות", value: choiceLabel("medications", form.medications) },
          Boolean(form.medications_list) && { label: "רשימת תרופות", value: form.medications_list, wide: true },
          { label: "ייעוץ תזונתי קודם", value: yesNo(form.previous_counseling) },
          Boolean(form.counseling_details) && { label: "פירוט הייעוץ", value: form.counseling_details, wide: true },
          Boolean(form.additional_comments) && { label: "הערות", value: form.additional_comments, wide: true },
        ]),
      },
    ],
  };
}

function mental(form: FormRows["mental"]): Body {
  const wishes = present([
    form.wants_more_zoom === true && "עוד זום",
    form.wants_one_on_one === true && "ליווי אישי עם עומר",
  ]);
  return {
    name: form.full_name,
    age: null,
    lines: present<RowLine>([
      Boolean(form.zoom_feeling) && { text: form.zoom_feeling as string, tone: "quiet" },
      wishes.length > 0 && { text: `מבקש ${wishes.join(" וגם ")}`, tone: "strong" },
    ]),
    alerts: [],
    sections: [
      {
        title: "האימון המנטלי",
        fields: [
          { label: "מסקנה מהאימון האחרון", value: form.last_session_conclusion, wide: true },
          { label: "חידוש בעניין המנטלי", value: form.mental_insight, wide: true },
          { label: "כלי שייקח להמשך", value: form.tool_to_take, wide: true },
        ],
      },
      {
        title: "מפגש הזום",
        fields: [
          { label: "הרגשה במהלך הזום", value: form.zoom_feeling, wide: true },
          { label: "רוצה עוד מפגשי זום", value: yesNo(form.wants_more_zoom) },
          { label: "רוצה ליווי אישי עם עומר", value: yesNo(form.wants_one_on_one) },
        ],
      },
    ],
  };
}

/** `today` is the Israel day, for the age of a form that stores only a birthdate. */
export function formView<K extends FormKind>(kind: K, form: FormRows[K], today: string): FormView {
  const views: { [Kind in FormKind]: (row: FormRows[Kind]) => Body } = {
    "pre-workout": preWorkout,
    "post-workout": postWorkout,
    nutrition: (row) => nutrition(row, today),
    mental,
  };
  return { id: form.id, userId: form.user_id, submittedAt: form.submitted_at, ...views[kind](form) };
}
