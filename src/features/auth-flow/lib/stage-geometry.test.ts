import { describe, expect, it } from "vitest";
import {
  INITIAL_STAGE,
  MOBILE_MAX_WIDTH,
  lerp,
  stageLayout,
  type StageDims,
} from "./stage-geometry";

const phone: StageDims = { width: 390, height: 844, logoW: 160, logoH: 179 };
const desktop: StageDims = { width: 1440, height: 900, logoW: 171, logoH: 191 };

function layoutOf(...args: Parameters<typeof stageLayout>) {
  const layout = stageLayout(...args);
  if (!layout) throw new Error("expected a layout");
  return layout;
}

function points(clip: string): Array<[number, number]> {
  const inner = clip.replace(/^polygon\(/, "").replace(/\)$/, "");
  return inner.split(",").map((pair) => {
    const [x, y] = pair.trim().split(" ").map((v) => parseFloat(v));
    return [x, y];
  });
}

describe("lerp", () => {
  it("goes from a to b", () => {
    expect(lerp(10, 20, 0)).toBe(10);
    expect(lerp(10, 20, 1)).toBe(20);
    expect(lerp(10, 20, 0.5)).toBe(15);
  });
});

describe("stageLayout", () => {
  it("treats 760px and narrower as the phone layout", () => {
    expect(MOBILE_MAX_WIDTH).toBe(760);
    const narrow = layoutOf(INITIAL_STAGE, { ...phone, width: 760 });
    const wide = layoutOf(INITIAL_STAGE, { ...phone, width: 761 });
    expect(narrow.heroInsetEnd).toBe("22px");
    expect(wide.heroInsetEnd).toMatch(/%$/);
  });

  it("keeps the paper below the screen before the opening on a phone", () => {
    const layout = layoutOf(INITIAL_STAGE, phone);
    for (const [, y] of points(layout.paperClip)) {
      expect(y).toBeGreaterThanOrEqual(phone.height);
    }
  });

  it("covers the whole screen with the paper once arrived", () => {
    for (const dims of [phone, desktop]) {
      const layout = layoutOf({ ...INITIAL_STAGE, opening: 1, mode: 1, arrival: 1 }, dims);
      const xs = points(layout.paperClip).map(([x]) => x);
      const ys = points(layout.paperClip).map(([, y]) => y);
      expect(Math.min(...xs)).toBe(0);
      expect(Math.max(...xs)).toBe(dims.width);
      expect(Math.min(...ys)).toBe(0);
      expect(Math.max(...ys)).toBe(dims.height);
    }
  });

  it("raises the paper higher on the code step than on the phone step", () => {
    const phoneStep = layoutOf({ ...INITIAL_STAGE, opening: 1, mode: 0 }, phone);
    const codeStep = layoutOf({ ...INITIAL_STAGE, opening: 1, mode: 1 }, phone);
    const top = (clip: string) => Math.min(...points(clip).map(([, y]) => y));
    expect(top(codeStep.paperClip)).toBeLessThan(top(phoneStep.paperClip));
    expect(parseFloat(codeStep.formTop)).toBeLessThan(parseFloat(phoneStep.formTop));
  });

  it("docks the logo in the top corner on a phone", () => {
    const layout = layoutOf({ ...INITIAL_STAGE, opening: 1, dock: 1 }, phone);
    const match = layout.brandTransform.match(/translate3d\(([-\d.]+)px,([-\d.]+)px,0\) scale\(([-\d.]+)\)/);
    expect(match).not.toBeNull();
    const [, x, y, scale] = match!.map(Number);
    const shownWidth = phone.logoW * scale;
    expect(shownWidth).toBeCloseTo(68, 0);
    // Right edge sits 19px from the screen's right edge (the start side in RTL).
    expect(x + phone.logoW / 2 + shownWidth / 2).toBeCloseTo(phone.width - 19, 0);
    expect(y + phone.logoH / 2 - (phone.logoH * scale) / 2).toBeCloseTo(17, 0);
  });

  it("centres the logo before it docks", () => {
    const layout = layoutOf(INITIAL_STAGE, phone);
    expect(layout.brandTransform).toContain(`translate3d(${phone.width / 2 - phone.logoW / 2}px`);
  });

  it("chamfers the credential rail as it becomes the code field", () => {
    const field = layoutOf({ ...INITIAL_STAGE, rail: 0 }, phone);
    const code = layoutOf({ ...INITIAL_STAGE, rail: 1 }, phone);
    expect(field.railShape).toContain("polygon(0 6px,6px 0");
    expect(code.railShape).toContain("polygon(0 15px,15px 0");
    expect(parseFloat(code.credentialHeight)).toBe(65);
    expect(code.stroke).not.toBe(field.stroke);
  });

  it("puts the paper on the left half on a wide screen", () => {
    const layout = layoutOf({ ...INITIAL_STAGE, opening: 1 }, desktop);
    const xs = points(layout.paperClip).map(([x]) => x);
    expect(Math.min(...xs)).toBe(0);
    expect(Math.max(...xs)).toBeLessThan(desktop.width * 0.7);
    expect(Math.max(...xs)).toBeGreaterThan(desktop.width * 0.4);
  });

  it("returns nothing to draw before the stage is measured", () => {
    expect(stageLayout(INITIAL_STAGE, { width: 0, height: 0, logoW: 0, logoH: 0 })).toBeNull();
  });
});
