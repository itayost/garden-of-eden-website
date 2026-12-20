/**
 * Geometry of the sign-in stage: where the logo, the paper plates, the
 * heading and the form sit for any mix of the flow's motion values.
 *
 * GSAP tweens the numbers in StageMotion; stageLayout() turns them into the
 * inline styles each frame. Pure, so the shapes are testable without a DOM.
 * Ported from the approved handoff mockup (garden-dashboard-handoff.html).
 */

export const MOBILE_MAX_WIDTH = 760;

/** The values the timelines tween. Each runs 0 to 1 (fold also goes negative). */
export type StageMotion = {
  /** Logo: centred (0) to docked in the corner (1). */
  dock: number;
  /** Paper: off screen (0) to in place (1). */
  opening: number;
  /** Step: phone (0) to code (1); overshoots a little while switching. */
  mode: number;
  /** The paper's bend while it moves, signed by direction. */
  fold: number;
  /** Credential field: phone input (0) to the six-digit rail (1). */
  rail: number;
  /** The button's shine sweep, as a translateX percent. */
  shine: number;
  /** A short logo swell at the end of the assembly. */
  pulse: number;
  /** After the code is accepted: the paper fills the screen (1). */
  arrival: number;
};

export const INITIAL_STAGE: StageMotion = {
  dock: 0,
  opening: 0,
  mode: 0,
  fold: 0,
  rail: 0,
  shine: -160,
  pulse: 0,
  arrival: 0,
};

export type StageDims = {
  width: number;
  height: number;
  /** The logo box's untransformed size. */
  logoW: number;
  logoH: number;
};

export type StageLayout = {
  brandTransform: string;
  paperClip: string;
  trimClip: string;
  deepClip: string;
  heroTop: string;
  heroInsetEnd: string;
  formWidth: string;
  formTop: string;
  credentialHeight: string;
  railShape: string;
  stroke: string;
  instructionsHeight: string;
  shine: string;
};

type Point = [number, number];

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const round = (n: number) => Math.round(n * 100) / 100;

function polygon(points: Point[]): string {
  return `polygon(${points.map(([x, y]) => `${round(x)}px ${round(y)}px`).join(",")})`;
}

function towards(from: Point[], to: Point[], t: number): Point[] {
  return from.map(([x, y], i) => [lerp(x, to[i][0], t), lerp(y, to[i][1], t)]);
}

/** Wide screens: the paper comes from the left with a bevelled right edge. */
function sidePlate(
  width: number,
  height: number,
  edge: number,
  bevel: number,
  fold: number,
  offset: number,
  arrival: number,
): string {
  const x = edge + offset;
  const shape: Point[] = [
    [0, 0],
    [Math.max(0, x - bevel), 0],
    [Math.max(0, x + bevel * 0.12), height * (0.17 + 0.037 * fold)],
    [Math.max(0, x + bevel * 0.12), height * (0.83 - 0.035 * fold)],
    [Math.max(0, x - bevel * 0.57), height],
    [0, height],
  ];
  const full: Point[] = [
    [0, 0],
    [width, 0],
    [width, 0],
    [width, height],
    [width, height],
    [0, height],
  ];
  return polygon(towards(shape, full, arrival));
}

/** Phones: the paper rises from the bottom with a bevelled top edge. */
function risingPlate(
  width: number,
  height: number,
  edge: number,
  bevel: number,
  fold: number,
  offset: number,
  arrival: number,
): string {
  const y = edge - offset;
  const shape: Point[] = [
    [0, height],
    [0, y + bevel],
    [width * (0.15 + 0.027 * fold), y],
    [width * (0.84 - 0.08 * fold), y],
    [width, y + bevel * 0.75],
    [width, height],
  ];
  const full: Point[] = [
    [0, height],
    [0, 0],
    [0, 0],
    [width, 0],
    [width, 0],
    [width, height],
  ];
  return polygon(towards(shape, full, arrival));
}

export function stageLayout(m: StageMotion, dims: StageDims): StageLayout | null {
  const { width, height, logoW, logoH } = dims;
  if (!width || !height || !logoW || !logoH) return null;

  const isPhone = width <= MOBILE_MAX_WIDTH;

  // Logo: shown width once docked, and the corner it docks to.
  const arc = Math.sin(Math.PI * m.dock);
  const shownWidth = lerp(isPhone ? 68 : 92, isPhone ? 54 : 84, m.arrival);
  const loginX = width - (isPhone ? 19 : Math.min(width * 0.07, 122)) - shownWidth / 2;
  const homeX = isPhone ? width - 17 - shownWidth / 2 : width - Math.max(width * 0.19, 160) / 2;
  const dockX = lerp(loginX, homeX, m.arrival);
  const dockY = lerp(isPhone ? 17 : 21, isPhone ? 8 : 30, m.arrival) + (logoH * shownWidth) / logoW / 2;
  const centreX = lerp(width * 0.5, dockX, m.dock) + arc * 18;
  const centreY = lerp(height * 0.47, dockY, m.dock) - arc * 33;
  const scale = lerp(1.06, shownWidth / logoW, m.dock) * (1 + m.pulse);
  const brandTransform = `translate3d(${round(centreX - logoW / 2)}px,${round(centreY - logoH / 2)}px,0) scale(${Math.round(scale * 10000) / 10000})`;

  // Paper plates: the edge position and its bevel.
  const fold = m.fold;
  const bend = Math.abs(fold);
  const edge = isPhone
    ? lerp(height + 82, height * (lerp(0.505, 0.422, m.mode) - fold * 0.031), m.opening)
    : lerp(-80, width * (lerp(0.503, 0.593, m.mode) + fold * 0.037), m.opening);
  const bevel = isPhone
    ? lerp(25, 46, m.mode) + bend * 23
    : Math.min(width * 0.091, lerp(101, 147, m.mode)) + bend * 32;
  const plate = (offset: number) =>
    isPhone
      ? risingPlate(width, height, edge, bevel, fold, offset, m.arrival)
      : sidePlate(width, height, edge, bevel, fold, offset, m.arrival);

  const formTop = isPhone
    ? edge + Math.max(31, Math.min(48, height * 0.051)) + m.mode * 8
    : height * lerp(0.363, 0.326, m.mode) + fold * 8;
  const chamfer = lerp(6, 15, m.rail);

  return {
    brandTransform,
    paperClip: plate(0),
    trimClip: plate(lerp(6, 16, bend)),
    deepClip: plate(lerp(12, 35, bend)),
    heroTop: `${round(height * (isPhone ? lerp(0.287, 0.218, m.mode) : lerp(0.351, 0.318, m.mode)))}px`,
    heroInsetEnd: isPhone ? "22px" : `${Math.max(52, Math.min(64, (edge / width) * 100 + 3.1))}%`,
    formWidth: isPhone ? "100%" : `${round(Math.max(width * 0.42, edge - bevel * 0.17))}px`,
    formTop: `${round(formTop)}px`,
    credentialHeight: `${round(54 + m.rail * 11)}px`,
    railShape: `polygon(0 ${chamfer}px,${chamfer}px 0,100% 0,100% calc(100% - ${chamfer}px),calc(100% - ${chamfer}px) 100%,0 100%)`,
    stroke: m.rail > 0.6 ? "#689774" : "#a6bca5",
    instructionsHeight: `${round((isPhone ? 54 : 63) + m.rail * 10)}px`,
    shine: `${m.shine}%`,
  };
}
