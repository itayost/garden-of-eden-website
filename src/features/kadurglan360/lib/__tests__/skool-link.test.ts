import { describe, it, expect } from "vitest";
import { skoolLink } from "../skool-link";

const BASE = "https://www.skool.com/group/about";

function params(url: string): Record<string, string> {
  return Object.fromEntries(new URL(url).searchParams.entries());
}

describe("skoolLink", () => {
  it("marks a visit with no campaign as from the landing page and names the button", () => {
    expect(params(skoolLink(BASE, "", "hero"))).toEqual({
      utm_source: "landing",
      utm_content: "hero",
    });
  });

  it("carries the ad's campaign parameters and fbclid over to Skool", () => {
    const search = "?utm_source=facebook&utm_medium=paid&utm_campaign=dec&utm_term=kids&fbclid=abc";
    expect(params(skoolLink(BASE, search, "final"))).toEqual({
      utm_source: "facebook",
      utm_medium: "paid",
      utm_campaign: "dec",
      utm_term: "kids",
      fbclid: "abc",
      utm_content: "final",
    });
  });

  it("appends the button to an existing utm_content", () => {
    expect(params(skoolLink(BASE, "?utm_content=video1", "sticky")).utm_content).toBe("video1_sticky");
  });

  it("ignores page parameters that are not campaign parameters", () => {
    expect(params(skoolLink(BASE, "?ref=me&utm_source=ig", "header"))).toEqual({
      utm_source: "ig",
      utm_content: "header",
    });
  });

  it("keeps the Skool path", () => {
    expect(skoolLink(BASE, "", "hero").startsWith(`${BASE}?`)).toBe(true);
  });

  it("returns the base unchanged when it is not a URL", () => {
    expect(skoolLink("not a url", "?utm_source=x", "hero")).toBe("not a url");
  });
});
