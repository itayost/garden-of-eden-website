import { afterEach, describe, expect, test } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";

import { build, questions } from "../../../lib/__tests__/fixtures";
import { QuestionResults } from "../QuestionResults";

// Nothing is mocked: the report is built by the real function from the shared fixture.
const report = build();

afterEach(cleanup);

function renderResults(over = report) {
  render(<QuestionResults questions={questions} summaries={over.questions} allRows={over.allRows} />);
}

/** The block of one Question, by its heading. */
const block = (heading: string) => {
  const item = screen.getByRole("heading", { level: 3, name: heading }).closest("li");
  if (item === null) throw new Error(`no block for ${heading}`);
  return within(item);
};

async function openWho(number: number) {
  fireEvent.click(screen.getByRole("button", { name: `מי ענה מה בשאלה ${number}` }));
  return within(await screen.findByRole("dialog"));
}

describe("QuestionResults: the answers of each Question", () => {
  test("a rating says its average and splits from 5 down to 1, with the end labels", () => {
    renderResults();
    const rating = block("1. כמה נהנית?");
    // Ratings 5, 4 and 2 average 3.67.
    expect(rating.getByText("דירוג 1 עד 5 · ענו 3 · ממוצע 3.7")).toBeTruthy();
    for (const label of ["5, מאוד", "4", "3", "2", "1, בכלל לא"]) {
      expect(rating.getByText(label)).toBeTruthy();
    }
  });

  test("a choice Question shows each option with its count and share", () => {
    renderResults();
    const choice = block("2. כמה פעמים?");
    expect(choice.getByText("פעמיים").parentElement).toHaveTextContent("67%");
    expect(choice.getByText("פעם אחת").parentElement).toHaveTextContent("33%");
    expect(choice.queryByText(/ולכן האחוזים מסתכמים/)).toBeNull();
  });

  test("a multiple choice Question says its shares add up past 100%", () => {
    renderResults();
    expect(
      block("3. מה עוזר?").getByText("אפשר היה לבחור כמה תשובות, ולכן האחוזים מסתכמים ביותר מ-100%."),
    ).toBeTruthy();
  });

  test("a free text Question shows what was written and by whom", () => {
    renderResults();
    expect(block("4. מה לשנות?").getByText("יותר משחקים")).toHaveTextContent("יותר משחקים · יונתן לוי");
  });

  test("a Question nobody answered says so, with no way to who answered", () => {
    renderResults(build({ responses: [] }));
    expect(screen.getAllByText("עוד אף אחד לא ענה על השאלה הזאת")).toHaveLength(questions.length);
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("QuestionResults: who answered what", () => {
  test("the Trainees are listed under the answer they gave, each a link to their page", async () => {
    renderResults();
    const dialog = await openWho(2);
    const twice = within(dialog.getByRole("region", { name: "פעמיים" }));
    expect(twice.getAllByRole("listitem")).toHaveLength(2);
    expect(twice.getByRole("link", { name: "יונתן לוי" })).toHaveAttribute("href", "/admin/users/p1");
    expect(within(dialog.getByRole("region", { name: "פעם אחת" })).getAllByRole("listitem")).toHaveLength(1);
  });
});
