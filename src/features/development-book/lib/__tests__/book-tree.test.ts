import { describe, expect, test } from "vitest";
import { drillCountLabel, parameterCountLabel, searchBook } from "../book-tree";

const book = [
  { id: "c1", nameHe: "טכני", parameters: [{ nameHe: "מסירה קצרה", number: 4 }, { nameHe: "בעיטה לשער", number: 6 }] },
  { id: "c2", nameHe: "טקטי", parameters: [{ nameHe: "תזמון המסירה", number: 13 }, { nameHe: "קריאת משחק", number: null }] },
];

describe("searchBook", () => {
  test("finds across categories, in the book's order, with the category's name", () => {
    expect(searchBook(book, " מסירה ").map((found) => [found.parameter.nameHe, found.categoryName])).toEqual([
      ["מסירה קצרה", "טכני"],
      ["תזמון המסירה", "טקטי"],
    ]);
  });
  test("finds by the exact number, not by a part of it", () => {
    expect(searchBook(book, "6").map((found) => found.parameter.nameHe)).toEqual(["בעיטה לשער"]);
    expect(searchBook(book, "1")).toEqual([]);
  });
  test("an empty search finds nothing, so the categories stay on screen", () => {
    expect(searchBook(book, "  ")).toEqual([]);
  });
});

describe("counts in words", () => {
  test("drills", () => {
    expect([0, 1, 5].map(drillCountLabel)).toEqual([null, "תרגיל אחד", "5 תרגילים"]);
  });
  test("parameters", () => {
    expect([0, 1, 5].map(parameterCountLabel)).toEqual(["אין פרמטרים", "פרמטר אחד", "5 פרמטרים"]);
  });
});
