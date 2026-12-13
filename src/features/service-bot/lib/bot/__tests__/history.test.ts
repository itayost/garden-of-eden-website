import { describe, expect, it } from "vitest";
import { botHistory, unansweredHasText, type StoredMessage } from "../history";

const NOW = new Date("2026-12-13T12:00:00Z");
const at = (minutesAgo: number) => new Date(NOW.getTime() - minutesAgo * 60_000).toISOString();
const message = (author: StoredMessage["author"], body: string | null, minutesAgo: number, kind = "text"): StoredMessage => ({
  author,
  kind,
  body,
  sentAt: at(minutesAgo),
});

describe("botHistory", () => {
  it("lays the messages out oldest first, as user and assistant turns", () => {
    expect(botHistory([message("bot", "שלום", 5), message("customer", "כמה עולה?", 10)])).toEqual([
      { role: "user", content: "כמה עולה?" },
      { role: "assistant", content: "שלום" },
    ]);
  });

  it("joins turns of one side and marks staff messages", () => {
    const history = botHistory([
      message("staff", "נחזור אליך", 20),
      message("customer", null, 29, "audio"),
      message("customer", "היי", 30),
    ]);
    expect(history).toEqual([
      { role: "user", content: "היי\n\n[הודעה קולית]" },
      { role: "assistant", content: "(הצוות כתב) נחזור אליך" },
    ]);
  });

  it("starts at a customer message", () => {
    expect(botHistory([message("customer", "שאלה", 1), message("bot", "פתיחה", 2)])).toEqual([
      { role: "user", content: "שאלה" },
    ]);
  });

  it("is empty without a customer message", () => {
    expect(botHistory([message("bot", "שלום", 1)])).toEqual([]);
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
