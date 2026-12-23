import { afterEach, describe, expect, test } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { NuqsTestingAdapter, type UrlUpdateEvent } from "nuqs/adapters/testing";

import { build, questions } from "../../../lib/__tests__/fixtures";
import { AnswerGrid } from "../AnswerGrid";

// Nothing is mocked: the report is built by the real function from the shared fixture.
// jsdom applies no CSS, so the desktop table and the phone cards are both in the page;
// the table is picked out by its role.
const report = build();

afterEach(cleanup);

function renderGrid(over: { rowCount?: number; page?: number; rows?: typeof report.rows } = {}) {
  const updates: UrlUpdateEvent[] = [];
  render(
    <NuqsTestingAdapter onUrlUpdate={(event) => updates.push(event)}>
      <AnswerGrid
        questions={questions}
        summaries={report.questions}
        rows={over.rows ?? report.rows}
        allRows={report.allRows}
        rowCount={over.rowCount ?? report.rowCount}
        page={over.page ?? 1}
      />
    </NuqsTestingAdapter>,
  );
  return updates;
}

const table = () => screen.getByRole("table");

describe("AnswerGrid: the table", () => {
  test("a column per Question, headed by its number and text, and the sent column", () => {
    renderGrid();
    const headers = within(table()).getAllByRole("columnheader");
    expect(headers).toHaveLength(6);
    expect(headers[0]).toHaveTextContent("חניך");
    expect(headers[1]).toHaveTextContent("1. כמה נהנית?");
    expect(headers[2]).toHaveTextContent("2. כמה פעמים?");
    expect(headers[3]).toHaveTextContent("3. מה עוזר?");
    expect(headers[4]).toHaveTextContent("4. מה לשנות?");
    expect(headers[5]).toHaveTextContent("נשלח");
  });

  test("a row per Response: the Trainee, the answers and when it was sent", () => {
    renderGrid();
    const rows = within(table()).getAllByRole("row");
    // The header, then the three Responses newest first.
    expect(rows).toHaveLength(4);
    const first = within(rows[1]);
    expect(first.getByText("יונתן לוי")).toBeTruthy();
    expect(first.getByText("קריית אתא · 2014")).toBeTruthy();
    expect(first.getByText("פעמיים")).toBeTruthy();
    expect(first.getByText("5 מ-5")).toBeTruthy();
    expect(first.getByText("תרגילי כדור, משחקונים")).toBeTruthy();
    expect(first.getByText("יותר משחקים")).toBeTruthy();
    expect(first.getByText("28.10 · 17:42")).toBeTruthy();
  });

  test("a Question left unanswered says so in its cell", () => {
    renderGrid();
    // אורי skipped the optional free-text Question.
    const row = within(within(table()).getAllByRole("row")[2]);
    expect(row.getByText("אורי בן דוד")).toBeTruthy();
    expect(row.getByText("לא ענה")).toBeTruthy();
  });

  test("a Question's heading opens its full results", async () => {
    renderGrid();
    fireEvent.click(within(table()).getByRole("button", { name: /מה לשנות\?/ }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByRole("heading", { name: "4. מה לשנות?" })).toBeTruthy();
    expect(within(dialog).getByText("יותר משחקים")).toBeTruthy();
  });
});

describe("AnswerGrid: one Response", () => {
  test("a row opens every answer of that Trainee and the way to their page", async () => {
    renderGrid();
    fireEvent.click(within(table()).getByRole("button", { name: /יונתן לוי/ }));
    const dialog = await screen.findByRole("dialog");

    expect(within(dialog).getByText("יונתן לוי")).toBeTruthy();
    expect(within(dialog).getByText(/נשלח 28\.10 · 17:42/)).toBeTruthy();
    questions.forEach((question, index) => {
      expect(within(dialog).getByText(`${index + 1}. ${question.text}`)).toBeTruthy();
    });
    expect(within(dialog).getByText("יותר משחקים")).toBeTruthy();
    expect(within(dialog).getByRole("link", { name: "לדף החניך" })).toHaveAttribute(
      "href",
      "/admin/users/p1",
    );
  });

  test("clicking anywhere on the row opens it, not only the name", async () => {
    renderGrid();
    fireEvent.click(within(table()).getByText("28.10 · 17:42"));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("יונתן לוי")).toBeTruthy();
  });
});

describe("AnswerGrid: the phone cards", () => {
  test("a card per Trainee lists the answers by Question number", () => {
    renderGrid();
    const articles = screen.getAllByRole("article");
    expect(articles).toHaveLength(3);
    const first = within(articles[0]);
    expect(first.getByText("יונתן לוי")).toBeTruthy();
    expect(first.getAllByRole("term").map((label) => label.textContent)).toEqual([
      "שאלה 1.",
      "שאלה 2.",
      "שאלה 3.",
      "שאלה 4.",
    ]);
    expect(first.getByText("28.10 · 17:42")).toBeTruthy();
  });

  test("a card opens the Response", async () => {
    renderGrid();
    fireEvent.click(within(screen.getAllByRole("article")[1]).getByRole("button"));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("אורי בן דוד")).toBeTruthy();
  });
});

describe("AnswerGrid: paging", () => {
  test("no pager for a single page", () => {
    renderGrid();
    expect(screen.queryByRole("button", { name: "עמוד הבא" })).toBeNull();
  });

  test("says which rows are shown, and the next page goes into the address", async () => {
    const updates = renderGrid({ rowCount: 45, page: 2 });
    expect(screen.getByText("מציג 21 עד 40 מתוך 45")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "עמוד הבא" }));
    await waitFor(() => expect(updates.length).toBe(1));
    expect(updates[0].searchParams.get("page")).toBe("3");
    expect(updates[0].options.shallow).toBe(false);
  });

  test("back to the first page leaves the address bare", async () => {
    const updates = renderGrid({ rowCount: 45, page: 2 });
    fireEvent.click(screen.getByRole("button", { name: "עמוד קודם" }));
    await waitFor(() => expect(updates.length).toBe(1));
    expect(updates[0].searchParams.has("page")).toBe(false);
  });
});
