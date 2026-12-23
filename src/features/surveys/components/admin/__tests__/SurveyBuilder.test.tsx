import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { toast } from "sonner";

import { TopBarActionsSlot } from "@/components/layout/TopBarActions";
import { emptyQuestion, newDraft } from "../../../lib/draft";
import type { SurveyDraft, SurveyState } from "../../../lib/types";
import { SurveyBuilder } from "../SurveyBuilder";

// Only the router and the server actions are stubbed: the builder's own state,
// its rules and the dialogs are real.
const push = vi.fn();
const replace = vi.fn();
const refresh = vi.fn();
const save = vi.fn();
const publish = vi.fn();
const unpublish = vi.fn();
const audienceYears = vi.fn();
const deleteSurvey = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace, refresh }),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/features/surveys/lib/actions/save-survey", () => ({
  saveSurveyDraftAction: (id: string | null, draft: SurveyDraft) => save(id, draft),
}));
vi.mock("@/features/surveys/lib/actions/publish-survey", () => ({
  publishSurveyAction: (id: string) => publish(id),
  unpublishSurveyAction: (id: string) => unpublish(id),
}));
vi.mock("@/features/surveys/lib/actions/audience-years", () => ({
  audienceYearsAction: (ids: string[]) => audienceYears(ids),
}));
vi.mock("@/features/surveys/lib/actions/delete-survey", () => ({
  deleteSurveyAction: (id: string) => deleteSurvey(id),
}));
// The preview popup imports the Trainee's send action, which a preview never calls.
vi.mock("@/features/surveys/lib/actions/submit-survey", () => ({
  submitSurveyResponseAction: () => Promise.reject(new Error("a preview sends nothing")),
}));

const TODAY = "2026-10-29";
const KA = "11111111-1111-4111-8111-111111111111";
const HA = "22222222-2222-4222-8222-222222222222";
const SURVEY_ID = "33333333-3333-4333-8333-333333333333";
const BRANCHES = [
  { id: KA, nameHe: "קריית אתא" },
  { id: HA, nameHe: "חיפה" },
];

const COMPLETE: SurveyDraft = {
  ...newDraft(TODAY),
  title: "איך היה לך באקדמיה?",
  branchIds: [KA],
  closesOn: "2026-11-05",
  questions: [{ ...emptyQuestion("rating"), text: "כמה נהנית?" }],
};

function renderBuilder(over: { surveyId?: string | null; initial?: SurveyDraft; state?: SurveyState } = {}) {
  return render(
    <>
      <TopBarActionsSlot />
      <SurveyBuilder
        surveyId={over.surveyId ?? null}
        initial={over.initial ?? newDraft(TODAY)}
        state={over.state ?? "draft"}
        branches={BRANCHES}
        today={TODAY}
      />
    </>,
  );
}

const type = (name: string | RegExp, value: string) =>
  fireEvent.change(screen.getByRole("textbox", { name }), { target: { value } });
const click = (name: string | RegExp, index = 0) =>
  fireEvent.click(screen.getAllByRole("button", { name })[index]);
/** A button of the bar at the bottom, or of the top bar. */
const press = (name: string) => click(name);
/** The row of a Question; pressing it opens or folds it, and one Question is open at a time. */
const row = (number: number) => screen.getByRole("button", { name: new RegExp(`^שאלה ?${number}(?!\\d)`) });
const openRow = (number: number) => {
  if (row(number).getAttribute("aria-expanded") === "false") fireEvent.click(row(number));
};
const typeQuestion = (number: number, value: string) => {
  openRow(number);
  type("השאלה", value);
};
/** What the Questions' rows say, all of them folded. */
const rowTexts = () => {
  const list = within(screen.getByRole("region", { name: /^שאלות/ }));
  list.queryAllByRole("button", { expanded: true }).forEach((button) => fireEvent.click(button));
  return list.queryAllByRole("button", { expanded: false }).map((button) => button.textContent);
};
const openMenu = () => fireEvent.keyDown(screen.getByRole("button", { name: "עוד פעולות" }), { key: "Enter" });

beforeEach(() => {
  for (const mock of [push, replace, refresh, save, publish, unpublish, audienceYears, deleteSurvey]) {
    mock.mockReset();
  }
  vi.mocked(toast.error).mockReset();
  save.mockResolvedValue({ success: true, surveyId: SURVEY_ID });
  publish.mockResolvedValue({ success: true });
  unpublish.mockResolvedValue({ success: true });
  deleteSurvey.mockResolvedValue({ success: true });
  audienceYears.mockResolvedValue({
    success: true,
    data: {
      years: [
        { year: 2014, count: 107 },
        { year: 2013, count: 98 },
      ],
      totalAllYears: 250,
    },
  });
});

afterEach(cleanup);

describe("SurveyBuilder: what is missing before publishing", () => {
  test("a new draft names the first two things it lacks and counts the rest, until nothing is missing", () => {
    renderBuilder();
    const note = () => screen.getByText("לפני פרסום:").closest("p");
    expect(note()).toHaveTextContent("לפני פרסום: צריך כותרת של 2 עד 120 תווים · צריך לבחור לפחות סניף אחד ועוד 1");

    type("כותרת", "איך היה לך באקדמיה?");
    fireEvent.click(screen.getByRole("checkbox", { name: "קריית אתא" }));
    expect(note()).toHaveTextContent("לפני פרסום: צריך לפחות שאלה אחת");

    click("דירוג 1 עד 5");
    expect(note()).toHaveTextContent("שאלה 1: חסר טקסט");
    typeQuestion(1, "כמה נהנית?");
    expect(screen.queryByText("לפני פרסום:")).toBeNull();
    expect(screen.getByText("מוכן לפרסום")).toBeTruthy();
  });

  test("a folded Question says on its own row what it lacks", () => {
    renderBuilder();
    click("בחירה אחת");
    expect(rowTexts()).toEqual(["שאלה 1שאלה בלי טקסטבחירה אחתחסר טקסט"]);
    typeQuestion(1, "כמה פעמים?");
    type("תשובה 1 בשאלה 1", "פעם אחת");
    expect(rowTexts()).toEqual(["שאלה 1כמה פעמים?בחירה אחתתשובה ריקה"]);
    openRow(1);
    type("תשובה 2 בשאלה 1", "פעמיים");
    expect(rowTexts()).toEqual(["שאלה 1כמה פעמים?בחירה אחת"]);
  });
});

describe("SurveyBuilder: server render", () => {
  const withChoice: SurveyDraft = {
    ...COMPLETE,
    questions: [
      { ...emptyQuestion("single_choice"), text: "כמה פעמים?", options: ["פעם אחת", "פעמיים"] },
      { ...emptyQuestion("text"), text: "מה לשנות?" },
    ],
  };
  const html = () =>
    renderToString(
      <SurveyBuilder surveyId={null} initial={withChoice} state="draft" branches={BRANCHES} today={TODAY} />,
    );

  // Every Question and option gets a random key per render pass. If one reached
  // the HTML, the server and the browser would disagree and React would report
  // a hydration mismatch, so two independent renders must come out identical.
  test("two renders are identical, so nothing random reaches the HTML", () => {
    expect(html()).toBe(html());
  });

  test("controls carry their focus ids by place, not by key", () => {
    expect(html()).toContain('data-focus-id="question-0:up"');
    expect(html()).toContain('data-focus-id="question-1:summary"');
  });
});

describe("SurveyBuilder: Questions", () => {
  /** A draft of free text Questions with these texts. */
  const withTexts = (...texts: string[]) =>
    renderBuilder({
      initial: { ...newDraft(TODAY), questions: texts.map((text) => ({ ...emptyQuestion("text"), text })) },
    });

  test("adds a Question of each kind, in order, and the new one opens and takes focus", () => {
    renderBuilder();
    click("דירוג 1 עד 5");
    click("בחירה אחת", 1);
    click("כמה תשובות", 1);
    click("טקסט חופשי", 1);
    expect(screen.getByRole("region", { name: "שאלות 4" })).toBeTruthy();
    expect(row(4)).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("textbox", { name: "השאלה" })).toHaveFocus();
    expect(screen.getByText("החניך כותב עד 1000 תווים")).toBeTruthy();
    expect(rowTexts()).toEqual([
      "שאלה 1שאלה בלי טקסטדירוג 1 עד 5חסר טקסט",
      "שאלה 2שאלה בלי טקסטבחירה אחתחסר טקסט",
      "שאלה 3שאלה בלי טקסטכמה תשובותחסר טקסט",
      "שאלה 4שאלה בלי טקסטטקסט חופשיחסר טקסט",
    ]);
  });

  test("one Question is open at a time, and a second press folds it", () => {
    withTexts("ראשונה", "שנייה");
    expect(screen.queryByRole("textbox", { name: "השאלה" })).toBeNull();
    fireEvent.click(row(1));
    fireEvent.click(row(2));
    expect(screen.getByRole("textbox", { name: "השאלה" })).toHaveValue("שנייה");
    expect(row(1)).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(row(2));
    expect(screen.queryByRole("textbox", { name: "השאלה" })).toBeNull();
  });

  test("the kind is picked from the four in view, and keeps the text", () => {
    withTexts("מה עוזר?");
    fireEvent.click(row(1));
    const kinds = within(screen.getByRole("group", { name: "סוג שאלה 1" }));
    expect(kinds.getByRole("button", { pressed: true })).toHaveTextContent("טקסט חופשי");
    fireEvent.click(kinds.getByRole("button", { name: "כמה תשובות" }));
    expect(kinds.getByRole("button", { pressed: true })).toHaveTextContent("כמה תשובות");
    expect(screen.getAllByRole("textbox", { name: /^תשובה \d+ בשאלה 1$/ })).toHaveLength(2);
    expect(screen.getByRole("textbox", { name: "השאלה" })).toHaveValue("מה עוזר?");
  });

  test("moves a Question up and down, and what was typed moves with it", () => {
    withTexts("", "");
    typeQuestion(1, "ראשונה");
    typeQuestion(2, "שנייה");

    click("הזזת שאלה 2 למעלה");
    expect(rowTexts()).toEqual(["שאלה 1שנייהטקסט חופשי", "שאלה 2ראשונהטקסט חופשי"]);
    click("הזזת שאלה 1 למטה");
    expect(rowTexts()).toEqual(["שאלה 1ראשונהטקסט חופשי", "שאלה 2שנייהטקסט חופשי"]);
  });

  test("the first Question cannot move up and the last cannot move down", () => {
    withTexts("ראשונה", "שנייה");
    expect(screen.getByRole("button", { name: "הזזת שאלה 1 למעלה" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "הזזת שאלה 2 למטה" })).toBeDisabled();
  });

  test("a moved Question keeps focus on the arrow that was pressed, at its new place", () => {
    withTexts("א", "ב", "ג");
    click("הזזת שאלה 1 למטה");
    expect(screen.getByRole("button", { name: "הזזת שאלה 2 למטה" })).toHaveFocus();
    click("הזזת שאלה 3 למעלה");
    expect(screen.getByRole("button", { name: "הזזת שאלה 2 למעלה" })).toHaveFocus();
  });

  test("a Question that reaches an end passes focus to the other arrow, which still works", () => {
    withTexts("א", "ב", "ג");
    click("הזזת שאלה 2 למטה");
    expect(screen.getByRole("button", { name: "הזזת שאלה 3 למטה" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "הזזת שאלה 3 למעלה" })).toHaveFocus();
    click("הזזת שאלה 3 למעלה");
    click("הזזת שאלה 2 למעלה");
    expect(screen.getByRole("button", { name: "הזזת שאלה 1 למעלה" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "הזזת שאלה 1 למטה" })).toHaveFocus();
  });

  test("deletes the open Question, and focus goes to the row that took its place", () => {
    withTexts("ראשונה", "שנייה");
    fireEvent.click(row(1));
    click("מחיקת השאלה");
    expect(row(1)).toHaveFocus();
    expect(rowTexts()).toEqual(["שאלה 1שנייהטקסט חופשי"]);
  });

  test("deleting the last Question puts focus on the add row", () => {
    withTexts("ראשונה", "שנייה");
    fireEvent.click(row(2));
    click("מחיקת השאלה");
    expect(screen.getByRole("button", { name: "דירוג 1 עד 5" })).toHaveFocus();
  });

  test("stops offering new Questions at 20", () => {
    const nineteen = Array.from({ length: 19 }, (_, index) => ({
      ...emptyQuestion("text"),
      text: `שאלה מספר ${index + 1}`,
    }));
    renderBuilder({ initial: { ...newDraft(TODAY), questions: nineteen } });
    for (const kind of ["דירוג 1 עד 5", "בחירה אחת", "כמה תשובות", "טקסט חופשי"]) {
      expect(screen.getByRole("button", { name: kind })).toBeEnabled();
    }

    click("טקסט חופשי");
    fireEvent.click(row(20));
    expect(screen.getByRole("region", { name: "שאלות 20" })).toBeTruthy();
    for (const kind of ["דירוג 1 עד 5", "בחירה אחת", "כמה תשובות", "טקסט חופשי"]) {
      expect(screen.getByRole("button", { name: kind })).toBeDisabled();
    }
  });

  test("a Question can be switched to be optional", () => {
    renderBuilder();
    click("טקסט חופשי");
    const required = screen.getByRole("switch", { name: "חובה לענות" });
    expect(required).toBeChecked();
    fireEvent.click(required);
    expect(required).not.toBeChecked();
  });
});

describe("SurveyBuilder: options", () => {
  function withChoice() {
    renderBuilder();
    click("בחירה אחת");
    type("תשובה 1 בשאלה 1", "פעם אחת");
    type("תשובה 2 בשאלה 1", "פעמיים");
  }
  const optionTexts = () =>
    screen.getAllByRole("textbox", { name: /^תשובה \d+ בשאלה 1$/ }).map((input) => (input as HTMLInputElement).value);

  test("a choice Question starts with two options and a rating with none", () => {
    renderBuilder();
    click("בחירה אחת");
    expect(screen.getAllByRole("textbox", { name: /^תשובה \d+ בשאלה 1$/ })).toHaveLength(2);
    click("דירוג 1 עד 5", 1);
    expect(screen.queryByRole("textbox", { name: /^תשובה \d+ בשאלה 2$/ })).toBeNull();
    expect(screen.getByRole("textbox", { name: "תווית לדירוג 1 בשאלה 2" })).toBeTruthy();
  });

  test("adds an option, which takes focus, up to ten", () => {
    withChoice();
    click("עוד תשובה");
    expect(screen.getByRole("textbox", { name: "תשובה 3 בשאלה 1" })).toHaveFocus();
    for (let count = 3; count < 10; count += 1) click("עוד תשובה");
    expect(optionTexts()).toHaveLength(10);
    expect(screen.getByRole("button", { name: "עוד תשובה" })).toBeDisabled();
  });

  test("moves an option, and what was typed moves with it", () => {
    withChoice();
    click("הזזת תשובה 1 למטה בשאלה 1");
    expect(optionTexts()).toEqual(["פעמיים", "פעם אחת"]);
    expect(screen.getByRole("button", { name: "הזזת תשובה 1 למעלה בשאלה 1" })).toBeDisabled();
  });

  test("removes the option it was pressed on", () => {
    withChoice();
    click("מחיקת תשובה 1 בשאלה 1");
    expect(optionTexts()).toEqual(["פעמיים"]);
  });

  test("a moved option keeps focus on the arrow that was pressed, or the other one at an end", () => {
    withChoice();
    click("עוד תשובה");
    click("הזזת תשובה 1 למטה בשאלה 1");
    expect(screen.getByRole("button", { name: "הזזת תשובה 2 למטה בשאלה 1" })).toHaveFocus();
    click("הזזת תשובה 2 למטה בשאלה 1");
    expect(screen.getByRole("button", { name: "הזזת תשובה 3 למעלה בשאלה 1" })).toHaveFocus();
  });

  test("deleting an option puts focus on the delete button of the one that took its place", () => {
    withChoice();
    click("עוד תשובה");
    click("מחיקת תשובה 1 בשאלה 1");
    expect(screen.getByRole("button", { name: "מחיקת תשובה 1 בשאלה 1" })).toHaveFocus();
  });

  test("deleting the last option puts focus on the add button", () => {
    withChoice();
    click("מחיקת תשובה 2 בשאלה 1");
    expect(screen.getByRole("button", { name: "עוד תשובה" })).toHaveFocus();
  });

  test("a rating's end labels are typed beside the scale; a blank one is no label", () => {
    renderBuilder();
    click("דירוג 1 עד 5");
    type("תווית לדירוג 1 בשאלה 1", "בכלל לא");
    type("תווית לדירוג 5 בשאלה 1", "מאוד");
    type("תווית לדירוג 5 בשאלה 1", "");
    expect((screen.getByRole("textbox", { name: "תווית לדירוג 1 בשאלה 1" }) as HTMLInputElement).value).toBe("בכלל לא");
    expect((screen.getByRole("textbox", { name: "תווית לדירוג 5 בשאלה 1" }) as HTMLInputElement).value).toBe("");
  });

  test("a blank option is outlined only after a publish was tried", () => {
    withChoice();
    click("עוד תשובה");
    expect(screen.queryByText("צריך למלא את התשובה או למחוק אותה")).toBeNull();
    press("פרסום");
    expect(screen.getByText("צריך למלא את התשובה או למחוק אותה")).toBeTruthy();
    expect(screen.getByRole("textbox", { name: "תשובה 3 בשאלה 1" })).toHaveAttribute("aria-invalid", "true");
  });
});

describe("SurveyBuilder: the audience", () => {
  test("ticking a branch asks for its birth years and shows each with its head count", async () => {
    renderBuilder();
    expect(audienceYears).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("checkbox", { name: "קריית אתא" }));
    expect(await screen.findByRole("button", { name: "2014, 107 חניכים" })).toBeTruthy();
    expect(audienceYears).toHaveBeenCalledWith([KA]);
    expect(screen.getByRole("button", { name: "2013, 98 חניכים" })).toBeTruthy();
    expect(screen.getByRole("status")).toHaveTextContent("יישלח ל-250 חניכים פעילים");
  });

  test("ticking a year narrows who it reaches, and unticking returns to every year", async () => {
    renderBuilder();
    fireEvent.click(screen.getByRole("checkbox", { name: "קריית אתא" }));
    const year = await screen.findByRole("button", { name: "2014, 107 חניכים" });
    fireEvent.click(year);
    expect(year).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("status")).toHaveTextContent("יישלח ל-107 חניכים פעילים");
    fireEvent.click(year);
    expect(screen.getByRole("status")).toHaveTextContent("יישלח ל-250 חניכים פעילים");
  });

  test("a server refusal to count is shown where the years would be", async () => {
    audienceYears.mockResolvedValue({ error: "מזהה לא תקין" });
    renderBuilder();
    fireEvent.click(screen.getByRole("checkbox", { name: "קריית אתא" }));
    expect(await screen.findByText("מזהה לא תקין")).toBeTruthy();
    expect(screen.queryByRole("status")).toBeNull();
  });

  test("a slow answer for branches that were changed since does not replace the newer one", async () => {
    let resolveFirst: (value: unknown) => void = () => undefined;
    audienceYears.mockImplementationOnce(() => new Promise((resolve) => (resolveFirst = resolve)));
    audienceYears.mockResolvedValueOnce({
      success: true,
      data: { years: [{ year: 2010, count: 5 }], totalAllYears: 5 },
    });
    renderBuilder();
    fireEvent.click(screen.getByRole("checkbox", { name: "קריית אתא" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "חיפה" }));
    expect(await screen.findByRole("button", { name: "2010, 5 חניכים" })).toBeTruthy();

    await act(async () => {
      resolveFirst({ success: true, data: { years: [{ year: 2001, count: 1 }], totalAllYears: 1 } });
      await new Promise((resolve) => setTimeout(resolve, 10));
    });
    expect(screen.queryByRole("button", { name: "2001, 1 חניכים" })).toBeNull();
    expect(screen.getByRole("button", { name: "2010, 5 חניכים" })).toBeTruthy();
  });
});

describe("SurveyBuilder: saving a draft", () => {
  test("saves the draft as typed, without publishing", async () => {
    renderBuilder({ initial: COMPLETE });
    press("שמירה כטיוטה");
    await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save).toHaveBeenCalledWith(null, COMPLETE);
    expect(publish).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
  });

  test("the first save replaces the page with the edit page, and the next save goes to the same Survey", async () => {
    renderBuilder({ initial: COMPLETE });
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("איך היה לך באקדמיה?");
    press("שמירה כטיוטה");
    await waitFor(() => expect(replace).toHaveBeenCalledWith(`/admin/surveys/${SURVEY_ID}/edit`));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("איך היה לך באקדמיה?");
    press("שמירה כטיוטה");
    await waitFor(() => expect(save).toHaveBeenCalledTimes(2));
    expect(save).toHaveBeenLastCalledWith(SURVEY_ID, COMPLETE);
    expect(replace).toHaveBeenCalledTimes(1);
  });

  test("the address is the router's to change: the history is never written to directly", async () => {
    const replaceState = vi.spyOn(window.history, "replaceState");
    renderBuilder({ initial: COMPLETE });
    press("שמירה כטיוטה");
    await waitFor(() => expect(replace).toHaveBeenCalled());
    expect(replaceState).not.toHaveBeenCalled();
    replaceState.mockRestore();
  });

  test("saving a Survey that already exists stays on its page and refreshes it", async () => {
    renderBuilder({ surveyId: SURVEY_ID, initial: COMPLETE });
    press("שמירה כטיוטה");
    await waitFor(() => expect(save).toHaveBeenCalledWith(SURVEY_ID, COMPLETE));
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    expect(replace).not.toHaveBeenCalled();
  });

  test("saving a published Survey refreshes the page so its state badge is current", async () => {
    renderBuilder({ surveyId: SURVEY_ID, initial: COMPLETE, state: "open" });
    press("שמירה");
    await waitFor(() => expect(save).toHaveBeenCalledWith(SURVEY_ID, COMPLETE));
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
  });

  test("the first save of a new Survey moves the address and does not also refresh", async () => {
    renderBuilder({ initial: COMPLETE });
    press("שמירה כטיוטה");
    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
    expect(refresh).not.toHaveBeenCalled();
  });

  test("a save that fails refreshes nothing", async () => {
    save.mockResolvedValue({ error: "השמירה נכשלה. נסו שוב." });
    renderBuilder({ surveyId: SURVEY_ID, initial: COMPLETE, state: "open" });
    press("שמירה");
    await screen.findByRole("alert");
    expect(refresh).not.toHaveBeenCalled();
  });

  test("a save that fails does not leave the page", async () => {
    save.mockResolvedValue({ error: "השמירה נכשלה. נסו שוב." });
    renderBuilder({ initial: COMPLETE });
    press("שמירה כטיוטה");
    await screen.findByRole("alert");
    expect(replace).not.toHaveBeenCalled();
  });

  test("a draft can be saved while it is still incomplete", async () => {
    renderBuilder();
    press("שמירה כטיוטה");
    await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
  });

  test("a refusal is shown, and cleared when something is edited", async () => {
    save.mockResolvedValue({ error: "השמירה נכשלה. נסו שוב." });
    renderBuilder({ initial: COMPLETE });
    press("שמירה כטיוטה");
    expect(await screen.findByRole("alert")).toHaveTextContent("השמירה נכשלה. נסו שוב.");
    type("כותרת", "איך היה לך באקדמיה, באמת?");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  test("a save that throws reads as a failed save", async () => {
    save.mockRejectedValue(new Error("network"));
    renderBuilder({ initial: COMPLETE });
    press("שמירה כטיוטה");
    expect(await screen.findByRole("alert")).toHaveTextContent("השמירה נכשלה. נסו שוב.");
  });
});

describe("SurveyBuilder: publishing", () => {
  test("with something missing, nothing is sent and every problem is listed", () => {
    renderBuilder();
    press("פרסום");
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("צריך כותרת של 2 עד 120 תווים");
    expect(alert).toHaveTextContent("צריך לבחור לפחות סניף אחד");
    expect(alert).toHaveTextContent("צריך לפחות שאלה אחת");
    expect(save).not.toHaveBeenCalled();
    expect(publish).not.toHaveBeenCalled();
  });

  test("saves, then publishes, then opens the Survey's page", async () => {
    renderBuilder({ initial: COMPLETE });
    press("פרסום");
    await waitFor(() => expect(push).toHaveBeenCalledWith(`/admin/surveys/${SURVEY_ID}`));
    expect(save).toHaveBeenCalledWith(null, COMPLETE);
    expect(publish).toHaveBeenCalledWith(SURVEY_ID);
    expect(save.mock.invocationCallOrder[0]).toBeLessThan(publish.mock.invocationCallOrder[0]);
    // The Survey's own page replaces this one; the edit page is never visited on the way.
    expect(replace).not.toHaveBeenCalled();
  });

  test("a second press while it is going does nothing", async () => {
    renderBuilder({ initial: COMPLETE });
    press("פרסום");
    press("פרסום");
    await waitFor(() => expect(push).toHaveBeenCalledTimes(1));
    expect(save).toHaveBeenCalledTimes(1);
  });

  test("every problem the server refuses with is listed, and nothing is opened", async () => {
    publish.mockResolvedValue({ error: "צריך כותרת של 2 עד 120 תווים · צריך לפחות שאלה אחת" });
    renderBuilder({ initial: COMPLETE });
    press("פרסום");
    const alert = await screen.findByRole("alert");
    expect(within(alert).getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "צריך כותרת של 2 עד 120 תווים",
      "צריך לפחות שאלה אחת",
    ]);
    expect(push).not.toHaveBeenCalled();
  });

  test("a failed save stops before publishing", async () => {
    save.mockResolvedValue({ error: "אין הרשאה לסקר הזה" });
    renderBuilder({ initial: COMPLETE });
    press("פרסום");
    expect(await screen.findByRole("alert")).toHaveTextContent("אין הרשאה לסקר הזה");
    expect(publish).not.toHaveBeenCalled();
  });

  test("a publish that fails after the first save moves the address to the saved draft", async () => {
    publish.mockResolvedValueOnce({ error: "הסקר השתנה בינתיים. נסו שוב." });
    renderBuilder({ initial: COMPLETE });
    press("פרסום");
    await screen.findByRole("alert");
    expect(replace).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledWith(`/admin/surveys/${SURVEY_ID}/edit`);
    expect(push).not.toHaveBeenCalled();
  });

  test("the refusal also reaches a toast, because the page that lists it is replaced", async () => {
    publish.mockResolvedValueOnce({ error: "צריך כותרת של 2 עד 120 תווים · צריך לפחות שאלה אחת" });
    renderBuilder({ initial: COMPLETE });
    press("פרסום");
    await screen.findByRole("alert");
    expect(toast.error).toHaveBeenCalledWith("צריך כותרת של 2 עד 120 תווים · צריך לפחות שאלה אחת");
  });

  test("a publish that fails for a Survey that was already saved leaves the address alone", async () => {
    publish.mockResolvedValueOnce({ error: "הסקר השתנה בינתיים. נסו שוב." });
    renderBuilder({ surveyId: SURVEY_ID, initial: COMPLETE });
    press("פרסום");
    await screen.findByRole("alert");
    expect(replace).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
  });

  test("a publish that fails after the first save keeps the saved Survey for the next try", async () => {
    publish.mockResolvedValueOnce({ error: "הסקר השתנה בינתיים. נסו שוב." });
    renderBuilder({ initial: COMPLETE });
    press("פרסום");
    await screen.findByRole("alert");
    press("פרסום");
    await waitFor(() => expect(push).toHaveBeenCalledWith(`/admin/surveys/${SURVEY_ID}`));
    expect(save).toHaveBeenNthCalledWith(2, SURVEY_ID, COMPLETE);
  });
});

describe("SurveyBuilder: a Survey that is already published", () => {
  test("offers save and return to draft, not publish", () => {
    renderBuilder({ surveyId: SURVEY_ID, initial: COMPLETE, state: "open" });
    expect(screen.queryByRole("button", { name: "פרסום" })).toBeNull();
    expect(screen.getAllByRole("button", { name: "שמירה" }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("button", { name: "החזרה לטיוטה" }).length).toBeGreaterThan(0);
  });

  test("returning to draft asks the server and refreshes the page", async () => {
    renderBuilder({ surveyId: SURVEY_ID, initial: COMPLETE, state: "open" });
    press("החזרה לטיוטה");
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(unpublish).toHaveBeenCalledWith(SURVEY_ID);
  });

  test("saving keeps it published: nothing is published again", async () => {
    renderBuilder({ surveyId: SURVEY_ID, initial: COMPLETE, state: "open" });
    press("שמירה");
    await waitFor(() => expect(save).toHaveBeenCalledWith(SURVEY_ID, COMPLETE));
    expect(publish).not.toHaveBeenCalled();
  });
});

describe("SurveyBuilder: preview and delete", () => {
  test("the preview is off until there is a Question to show", () => {
    renderBuilder();
    expect(screen.getAllByRole("button", { name: "תצוגה מקדימה" })[0]).toBeDisabled();
  });

  test("the preview opens the popup with the draft and sends nothing", () => {
    renderBuilder({ initial: COMPLETE });
    press("תצוגה מקדימה");
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("איך היה לך באקדמיה?")).toBeTruthy();
    expect(save).not.toHaveBeenCalled();
  });

  test("a new Survey has nothing to delete yet", () => {
    renderBuilder();
    expect(screen.queryByRole("button", { name: "עוד פעולות" })).toBeNull();
  });

  test("deleting asks first, then removes the Survey and goes back to the list", async () => {
    renderBuilder({ surveyId: SURVEY_ID, initial: COMPLETE });
    openMenu();
    fireEvent.click(await screen.findByRole("menuitem", { name: "מחיקת הטיוטה" }));
    expect(deleteSurvey).not.toHaveBeenCalled();
    fireEvent.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "מחיקה" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/admin/surveys"));
    expect(deleteSurvey).toHaveBeenCalledWith(SURVEY_ID);
  });
});
