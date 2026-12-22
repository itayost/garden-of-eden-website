import { describe, expect, it } from "vitest";
import { fadeMask, scrollEdges } from "./scroll-edges";

describe("scrollEdges", () => {
  it("reports both edges reached when nothing overflows", () => {
    expect(scrollEdges({ scrollLeft: 0, clientWidth: 500, scrollWidth: 500 })).toEqual({
      atStart: true,
      atEnd: true,
    });
  });

  it("is at the start and not the end before any scroll", () => {
    expect(scrollEdges({ scrollLeft: 0, clientWidth: 500, scrollWidth: 1200 })).toEqual({
      atStart: true,
      atEnd: false,
    });
  });

  it("reads right-to-left scrolling, where scrollLeft runs negative", () => {
    expect(scrollEdges({ scrollLeft: -300, clientWidth: 500, scrollWidth: 1200 })).toEqual({
      atStart: false,
      atEnd: false,
    });
    expect(scrollEdges({ scrollLeft: -700, clientWidth: 500, scrollWidth: 1200 })).toEqual({
      atStart: false,
      atEnd: true,
    });
  });

  it("reads left-to-right scrolling", () => {
    expect(scrollEdges({ scrollLeft: 700, clientWidth: 500, scrollWidth: 1200 })).toEqual({
      atStart: false,
      atEnd: true,
    });
  });

  it("allows a pixel of rounding at either edge", () => {
    expect(scrollEdges({ scrollLeft: -0.5, clientWidth: 500, scrollWidth: 1200 }).atStart).toBe(true);
    expect(scrollEdges({ scrollLeft: -699.4, clientWidth: 500, scrollWidth: 1200 }).atEnd).toBe(true);
  });
});

describe("fadeMask", () => {
  it("fades only the end that still hides items", () => {
    expect(fadeMask(true, { atStart: true, atEnd: true })).toBeUndefined();
    expect(fadeMask(true, { atStart: true, atEnd: false })).toMatch(/^linear-gradient\(to left, #000 0, .*transparent 100%\)$/);
    expect(fadeMask(false, { atStart: false, atEnd: true })).toMatch(/^linear-gradient\(to right, transparent 0, .*#000 100%\)$/);
  });
});
