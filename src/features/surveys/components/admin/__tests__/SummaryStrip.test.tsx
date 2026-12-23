import { afterEach, describe, expect, test } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";

import { build } from "../../../lib/__tests__/fixtures";
import { SummaryStrip } from "../SummaryStrip";

// Nothing is mocked: the report comes from the real buildSurveyReport.
afterEach(cleanup);

describe("SummaryStrip", () => {
  const report = build();

  test("one sentence says who answered, out of whom, and how many never saw it", () => {
    render(<SummaryStrip totals={report.totals} byBranch={report.byBranch} />);
    // The Audience is 6 Trainees plus p7, who answered and has since left it: 7. Five saw it (p7 answered).
    expect(report.totals).toEqual({ audience: 7, seen: 5, answered: 3, ratePct: 60 });
    expect(screen.getByRole("region", { name: "סיכום התשובות" })).toHaveTextContent(
      "3 ענו מתוך 5 שראו. עוד 2 לא ראו את הסקר",
    );
  });

  test("the bar is drawn out of the Audience and says its numbers to a screen reader", () => {
    render(<SummaryStrip totals={report.totals} byBranch={report.byBranch} />);
    const bar = screen.getByRole("img", { name: /מתוך 7 חניכים: ענו 3, ראו ולא ענו 2, לא ראו 2/ });
    const [answered, seenOnly] = Array.from(bar.children) as HTMLElement[];
    expect(parseFloat(answered.style.inlineSize)).toBeCloseTo((3 / 7) * 100, 1);
    expect(parseFloat(seenOnly.style.inlineSize)).toBeCloseTo((2 / 7) * 100, 1);
  });

  test("answered out of seen for each branch", () => {
    render(<SummaryStrip totals={report.totals} byBranch={report.byBranch} />);
    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual(
      report.byBranch.map((branch) => `${branch.name} ${branch.answered} מ-${branch.seen}`),
    );
  });

  test("an empty Survey draws no NaN", () => {
    const empty = build({ responses: [], seen: [], audience: [] });
    render(<SummaryStrip totals={empty.totals} byBranch={empty.byBranch} />);
    const [answered, seenOnly] = Array.from(screen.getByRole("img").children) as HTMLElement[];
    expect([answered.style.inlineSize, seenOnly.style.inlineSize]).toEqual(["0%", "0%"]);
  });
});
