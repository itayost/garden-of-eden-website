import { describe, expect, it } from "vitest";
import type { FormRows } from "../kinds";
import { formView, injuryText } from "../form-view";

const TODAY = "2026-12-23";
const base = { id: "f", user_id: "u", submitted_at: "2026-12-22T14:20:00Z", full_name: "עומר לוי" };
const pre = (o: object) => ({ ...base, age: 13, ...o }) as unknown as FormRows["pre-workout"];
const post = (o: object) =>
  ({ ...base, difficulty_level: null, satisfaction_level: null, ...o }) as unknown as FormRows["post-workout"];

describe("injuryText", () => {
  it("reads the ways of saying there is none", () => {
    for (const none of [null, "", " אין ", "אין.", "לא", "No", "-"]) expect(injuryText(none)).toBeNull();
  });

  it("keeps an injury, also one that starts with a no", () => {
    expect(injuryText("כאב קל בברך")).toBe("כאב קל בברך");
    expect(injuryText("לא יכול לקפוץ על רגל ימין")).toBe("לא יכול לקפוץ על רגל ימין");
  });
});

describe("formView", () => {
  it("puts an injury first in the row and as an alert, and not again among the fields", () => {
    const view = formView("pre-workout", pre({ recent_injury: "כאב בברך", sleep_hours: "4-6" }), TODAY);
    expect(view.lines).toEqual([
      { text: "כאב בברך", tone: "attention" },
      { text: "שינה: 4 עד 6 שעות", tone: "strong" },
    ]);
    expect(view.alerts).toEqual([{ title: "פציעה אחרונה", text: "כאב בברך" }]);
    expect(view.sections[0].fields.map((f) => f.label)).not.toContain("פציעה אחרונה");
  });

  it("leaves the row empty when nothing stands out", () => {
    const view = formView("pre-workout", pre({ recent_injury: "אין", sleep_hours: "8-11" }), TODAY);
    expect(view.lines).toEqual([]);
    expect(view.sections[0].fields).toContainEqual({ label: "פציעה אחרונה", value: "אין" });
  });

  it("marks a hard or a disappointing training", () => {
    const calm = formView("post-workout", post({ difficulty_level: 7, satisfaction_level: 9 }), TODAY);
    const rough = formView("post-workout", post({ difficulty_level: 6, satisfaction_level: 4 }), TODAY);
    expect(calm.lines).toEqual([{ text: "קושי 7, שביעות רצון 9", tone: "quiet" }]);
    expect(rough.lines[0].tone).toBe("strong");
  });

  it("names an allergy with no details, and the age by the birthday", () => {
    const form = {
      ...base,
      allergies: true,
      allergies_details: null,
      chronic_conditions: false,
      weight: 46,
      height: 158,
      profile: { full_name: "נועה ברק", birthdate: "2012-12-24", position: null },
    } as unknown as FormRows["nutrition"];
    const view = formView("nutrition", form, TODAY);
    expect(view.name).toBe("נועה ברק");
    expect(view.age).toBe(13);
    expect(view.lines.map((line) => line.text)).toEqual(['46 ק"ג, 158 ס"מ', "אלרגיה: יש, בלי פירוט"]);
  });
});
