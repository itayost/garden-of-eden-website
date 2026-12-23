import { describe, expect, it } from "vitest";
import { openEntry } from "../open-entry";

const page = { number: 2, size: 3, loading: false };
const ids = ["a", "b", "c"];

describe("openEntry", () => {
  it("opens the first one, unasked, when the address names none", () => {
    expect(openEntry(ids, null, page)).toEqual({ index: 0, asked: false, place: 4 });
  });
  it("opens the one the address names", () => {
    expect(openEntry(ids, "c", page)).toEqual({ index: 2, asked: true, place: 6 });
  });
  it("falls back to the first, unasked, for one that is not on the page", () => {
    expect(openEntry(ids, "z", page)).toEqual({ index: 0, asked: false, place: 4 });
  });
  it("opens the edge of a page it stepped into", () => {
    expect(openEntry(ids, "first", page)).toEqual({ index: 0, asked: true, place: 4 });
    expect(openEntry(ids, "last", page)).toEqual({ index: 2, asked: true, place: 6 });
  });
  it("keeps the entry it stepped from while the next page is on its way", () => {
    expect(openEntry(ids, "first", { ...page, loading: true })).toEqual({ index: 2, asked: true, place: 3 });
    expect(openEntry(ids, "last", { ...page, loading: true })).toEqual({ index: 0, asked: true, place: 7 });
  });
  it("has nothing to open on an empty page", () => {
    expect(openEntry([], null, page).index).toBe(-1);
    expect(openEntry([], "first", page).index).toBe(-1);
  });
});
