import { describe, expect, it } from "vitest";
import { botHistory, HISTORY_LIMIT, unansweredHasText, type StoredMessage } from "../history";

const NOW = new Date("2026-12-13T12:00:00Z");
const at = (minutesAgo: number) => new Date(NOW.getTime() - minutesAgo * 60_000).toISOString();
const message = (author: StoredMessage["author"], body: string | null, minutesAgo: number, kind = "text"): StoredMessage => ({
  author,
  kind,
  body,
  sentAt: at(minutesAgo),
});

describe("botHistory", () => {
  it("lays the last day out oldest first, as user and assistant turns", () => {
    const history = botHistory(
      [message("bot", "שלום", 5), message("customer", "כמה עולה?", 10), message("customer", "ישן", 25 * 60)],
      NOW,
    );
    expect(history).toEqual([
      { role: "user", content: "כמה עולה?" },
      { role: "assistant", content: "שלום" },
    ]);
  });

  it("joins turns of one side and marks staff messages", () => {
    const history = botHistory(
      [message("customer", "היי", 30), message("customer", null, 29, "audio"), message("staff", "נחזור אליך", 20)],
      NOW,
    );
    expect(history).toEqual([
      { role: "user", content: "היי\n\n[הודעה קולית]" },
      { role: "assistant", content: "(הצוות כתב) נחזור אליך" },
    ]);
  });

  it("starts at a customer message and keeps the newest messages only", () => {
    const many = Array.from({ length: HISTORY_LIMIT + 5 }, (_, i) =>
      message(i % 2 === 0 ? "customer" : "bot", `m${i}`, 100 - i),
    );
    const history = botHistory([message("bot", "פתיחה", 200), ...many], NOW);
    expect(history[0].role).toBe("user");
    expect(history.at(-1)!.content).toBe(`m${HISTORY_LIMIT + 4}`);
    expect(history.length).toBeLessThanOrEqual(HISTORY_LIMIT);
  });

  it("is empty without a customer message", () => {
    expect(botHistory([message("bot", "שלום", 1)], NOW)).toEqual([]);
  });
});

describe("unansweredHasText", () => {
  it("sees a question sent before a photo", () => {
    expect(unansweredHasText([message("customer", null, 1, "image"), message("customer", "כמה עולה?", 2)])).toBe(true);
  });

  it("looks only past the last answer", () => {
    expect(
      unansweredHasText([message("customer", null, 1, "audio"), message("bot", "שלום", 2), message("customer", "היי", 3)]),
    ).toBe(false);
  });
});
