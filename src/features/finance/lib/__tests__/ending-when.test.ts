import { describe, expect, it } from "vitest";
import { endingWhen } from "../ending-when";
import type { EndingInput } from "../ending-soon";

const base: EndingInput = {
  profileId: "p",
  status: "ending_soon",
  endsOn: "2026-12-24",
  sessionsLeft: null,
  cardsOnly: false,
  booked: 0,
  reminded: false,
  linkWaiting: false,
  frozen: null,
  paidInArbox: false,
};
const byDate = (daysLeft: number) => ({ ...base, by: "date" as const, daysLeft });
const card = (sessionsLeft: number, daysLeft: number, booked = 0) => ({
  ...base,
  endsOn: "2027-01-20",
  by: "sessions" as const,
  cardsOnly: true,
  sessionsLeft,
  daysLeft,
  booked,
});

describe("endingWhen", () => {
  it("leads with the day for a plan that ends by date", () => {
    expect(endingWhen(byDate(4))).toEqual({ day: "24.12", main: null, note: "4 ימים", urgent: false });
  });

  it("marks three days or less, and says today in words", () => {
    expect(endingWhen(byDate(3)).urgent).toBe(true);
    expect(endingWhen(byDate(1)).note).toBe("יום אחד");
    expect(endingWhen(byDate(0))).toMatchObject({ note: "מסתיים היום", urgent: true });
  });

  it("leads with the sessions for a card, with what is booked and the last day", () => {
    expect(endingWhen(card(2, 28, 1))).toEqual({
      day: null,
      main: "2 אימונים",
      note: "אחד שמור · עד 20.1",
      urgent: false,
    });
    expect(endingWhen(card(1, 1))).toMatchObject({ main: "אימון אחד", note: "יום אחד · עד 20.1", urgent: true });
    expect(endingWhen(card(0, 0, 3))).toMatchObject({ main: "0 נותרו", note: "3 שמורים · היום · עד 20.1" });
  });

  it("counts back for one that ended", () => {
    expect(endingWhen({ ...base, daysAgo: 0 }).note).toBe("הסתיים היום");
    expect(endingWhen({ ...base, daysAgo: 1 })).toEqual({ day: "24.12", main: null, note: "לפני יום", urgent: true });
    expect(endingWhen({ ...base, daysAgo: 6 }).note).toBe("לפני 6 ימים");
  });
});
