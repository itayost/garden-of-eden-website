import { afterEach, describe, expect, test } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";

import type { SurveyListRow } from "../../../lib/queries";
import { SurveyListTable } from "../SurveyListTable";

const ROW: SurveyListRow = {
  id: "33333333-3333-4333-8333-333333333333",
  title: "איך היה לך באקדמיה?",
  state: "open",
  branchNames: ["קריית אתא"],
  birthYears: [],
  answered: 12,
  seen: 30,
  audience: 40,
  ratePct: 40,
  opensOn: "2026-10-22",
  closesOn: null,
  closedOn: null,
  writerName: "עדן",
};

const TODAY = "2026-10-29";

afterEach(cleanup);

describe("SurveyListTable: the answered column", () => {
  test("an open survey shows how many of those who saw it answered", () => {
    render(<SurveyListTable rows={[ROW]} today={TODAY} />);
    // Once in the table and once in the phone's list: jsdom applies no CSS.
    expect(screen.getAllByText("12 מ-30 שראו")).toHaveLength(2);
    expect(screen.getByRole("progressbar", { name: "ענו 12 מ-30 שראו" })).toBeTruthy();
  });

  test("an open survey nobody has seen says so instead of 0 out of 0", () => {
    render(<SurveyListTable rows={[{ ...ROW, answered: 0, seen: 0, ratePct: 0 }]} today={TODAY} />);
    expect(screen.getAllByText("עוד אף אחד לא ראה")).toBeTruthy();
    expect(screen.queryByText(/מ-0 שראו/)).toBeNull();
  });

  test("a draft has not been sent and a scheduled survey has not opened", () => {
    render(
      <SurveyListTable
        rows={[
          { ...ROW, id: "a", state: "draft", seen: 0 },
          { ...ROW, id: "b", state: "scheduled", seen: 0, opensOn: "2026-11-02" },
        ]}
        today={TODAY}
      />,
    );
    expect(screen.getAllByText("טיוטה, עוד לא נשלח")).toBeTruthy();
    expect(screen.getAllByText("ייפתח ב-2.11")).toBeTruthy();
    expect(screen.queryByText("עוד אף אחד לא ראה")).toBeNull();
  });
});

describe("SurveyListTable: where a row leads", () => {
  test("a draft opens in the builder and anything else in the results", () => {
    render(
      <SurveyListTable
        rows={[
          { ...ROW, id: "draft-1", title: "טיוטה", state: "draft" },
          { ...ROW, id: "open-1", title: "פתוח" },
        ]}
        today={TODAY}
      />,
    );
    for (const link of screen.getAllByRole("link", { name: /^טיוטה/ })) {
      expect(link.getAttribute("href")).toBe("/admin/surveys/draft-1/edit");
    }
    for (const link of screen.getAllByRole("link", { name: /^פתוח/ })) {
      expect(link.getAttribute("href")).toBe("/admin/surveys/open-1");
    }
  });
});

describe("SurveyListTable: where a survey stands", () => {
  test("only one about to close is marked, and an ended one says when it ended", () => {
    render(
      <SurveyListTable
        rows={[
          { ...ROW, id: "a", closesOn: "2026-10-30" },
          { ...ROW, id: "b", closesOn: "2026-11-20" },
          { ...ROW, id: "c", state: "ended", closesOn: "2026-11-20", closedOn: "2026-10-25" },
        ]}
        today={TODAY}
      />,
    );
    expect(screen.getAllByText("נסגר מחר")[0]).toHaveClass("text-attention-ink");
    expect(screen.getAllByText("נסגר ב-20.11")[0]).not.toHaveClass("text-attention-ink");
    expect(screen.getAllByText("הסתיים ב-25.10")).toHaveLength(2);
  });
});
