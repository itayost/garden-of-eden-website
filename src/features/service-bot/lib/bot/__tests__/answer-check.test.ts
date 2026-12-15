import { describe, expect, it } from "vitest";
import { answerProblems, answerWords, MAX_ANSWER_WORDS, withLinks } from "../answer-check";

describe("answerProblems", () => {
  it("passes a short answer with catalog prices", () => {
    expect(answerProblems("המנוי החודשי עולה 450 ₪ וכולל 8 אימונים.", [450, 1200])).toEqual([]);
  });

  it("refuses an amount the bot was not given", () => {
    expect(answerProblems("המנוי עולה 400 ש\"ח", [450])).toEqual(["סכום שלא מופיע בקטלוג או בידע שקיבלת: 400"]);
  });

  it("refuses a price per session even when it is a catalog price", () => {
    expect(answerProblems("זה יוצא 150 ₪ לאימון", [150])).toEqual(["מחיר לאימון בודד, שהאקדמיה לא מציגה"]);
  });

  it("refuses an empty or a long answer", () => {
    expect(answerProblems("  ", [])).toEqual(["התשובה ריקה"]);
    const long = Array.from({ length: MAX_ANSWER_WORDS + 1 }, () => "מילה").join(" ");
    expect(answerProblems(long, [])).toEqual([`${MAX_ANSWER_WORDS + 1} מילים, יותר מ-${MAX_ANSWER_WORDS}`]);
  });
});

describe("answerWords", () => {
  it("does not count links or punctuation", () => {
    expect(answerWords("להרשמה: https://www.edengarden.co.il/join?branch=haifa - בהצלחה!")).toBe(2);
  });
});

describe("withLinks", () => {
  const link = "https://www.edengarden.co.il/join?branch=haifa";

  it("adds a link the answer left out, on its own line", () => {
    expect(withLinks("אפשר להירשם כאן:", [link])).toBe(`אפשר להירשם כאן:\n${link}`);
  });

  it("keeps an answer that already has the link as it is", () => {
    expect(withLinks(`להרשמה ${link}`, [link, link])).toBe(`להרשמה ${link}`);
  });
});
