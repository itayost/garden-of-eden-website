import type { gsap as gsapInstance } from "gsap";
import type { FlowStep } from "./flow";
import { LEAF_COUNT } from "./logo-pieces";
import { INITIAL_STAGE, type StageMotion } from "./stage-geometry";

/**
 * The flow's GSAP timelines, ported from the approved handoff mockup. Each
 * tweens the shared StageMotion object (drawn by stageLayout() on update)
 * and the elements of one stage, found by their data-af names inside it.
 * Only transform, opacity and clip-path move, so phones keep up.
 */

type Gsap = typeof gsapInstance;
type Timeline = gsap.core.Timeline;

export type StageTargets = {
  gsap: Gsap;
  root: HTMLElement;
  motion: StageMotion;
  render: () => void;
};

const OTHER: Record<FlowStep, FlowStep> = { phone: "code", code: "phone" };

function all(root: HTMLElement, selector: string): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(selector));
}

function one(root: HTMLElement, name: string): HTMLElement | null {
  return root.querySelector<HTMLElement>(`[data-af="${name}"]`);
}

const named = (root: HTMLElement, ...names: string[]) =>
  names.map((name) => one(root, name)).filter((el): el is HTMLElement => el !== null);

/** The parts of one step (labels, fields, button text), not its heading. */
const stepParts = (root: HTMLElement, step: FlowStep) => all(root, `[data-step="${step}"]`);
const titleLines = (root: HTMLElement, step: FlowStep) =>
  all(root, `[data-af-title="${step}"] [data-af-line]`);

function shine(tl: Timeline, motion: StageMotion, at: number) {
  tl.set(motion, { shine: -140 }, at);
  tl.to(motion, { shine: 400, duration: 0.47, ease: "power2.inOut" }, at);
}

/** Everything back to the moment before the opening, showing `step`. */
export function resetStage({ gsap, root, motion }: StageTargets, step: FlowStep) {
  const code = step === "code" ? 1 : 0;
  Object.assign(motion, INITIAL_STAGE, { mode: code, rail: code });
  const pieces = all(root, "[data-af-piece]");
  gsap.set(named(root, "hero", "form", "splash", "rim", "plate-deep", "plate-trim"), { autoAlpha: 0 });
  gsap.set(named(root, "plate-home", "confirmed", "brand-dark"), { autoAlpha: 0 });
  gsap.set(pieces, { x: 0, y: 0, scale: 1, rotation: 0, autoAlpha: 0 });
  gsap.set(stepParts(root, step), { x: 0, y: 0, autoAlpha: 1 });
  gsap.set(stepParts(root, OTHER[step]), { x: 0, y: 13, autoAlpha: 0 });
  gsap.set([...titleLines(root, "phone"), ...titleLines(root, "code")], { yPercent: 105, autoAlpha: 0 });
  gsap.set(all(root, "[data-af-digit-line]"), { scaleY: code, autoAlpha: code });
  gsap.set(all(root, "[data-af-digit]"), { scaleY: 1, opacity: 1 });
  gsap.set(named(root, "rule"), { scaleX: 0 });
}

/** The logo assembles from its leaves, docks, and the paper opens. */
export function openingTimeline(targets: StageTargets, step: FlowStep, onComplete: () => void): Timeline {
  const { gsap, root, motion, render } = targets;
  const tl = gsap.timeline({ paused: true, onUpdate: render, onComplete });
  const pieces = all(root, "[data-af-piece]");

  pieces.slice(0, LEAF_COUNT).forEach((leaf, i) => {
    const angle = -1.6 + i * 0.71;
    const reach = 92 + i * 6;
    const start = { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach };
    const mid = { x: Math.cos(angle + 0.91) * 49, y: Math.sin(angle + 0.91) * 49 };
    const near = { x: Math.cos(angle + 1.41) * 11, y: Math.sin(angle + 1.41) * 11 };
    const at = 0.046 + i * 0.024;
    gsap.set(leaf, { x: start.x, y: start.y, rotation: -32 - i * 4, scale: 0.64 });
    tl.to(leaf, { autoAlpha: 1, duration: 0.23, ease: "sine.out" }, at);
    tl.to(
      leaf,
      {
        motionPath: { path: [start, mid, near, { x: 0, y: 0 }], curviness: 1.3 },
        rotation: 0,
        scale: 1,
        duration: 0.64,
        ease: "power3.out",
      },
      at,
    );
  });
  const [trunk, wordmark] = pieces.slice(LEAF_COUNT);
  if (trunk) tl.fromTo(trunk, { y: 13, scale: 0.88 }, { y: 0, scale: 1, autoAlpha: 1, duration: 0.46, ease: "land" }, 0.26);
  if (wordmark) tl.fromTo(wordmark, { y: 16 }, { y: 0, autoAlpha: 1, duration: 0.48, ease: "land" }, 0.55);

  const splash = one(root, "splash");
  const deep = one(root, "plate-deep");
  tl.to(splash, { autoAlpha: 1, duration: 0.57, ease: "sine.out" }, 0.09);
  tl.to(motion, { pulse: 0.07, duration: 0.21, ease: "power2.out" }, 0.59);
  tl.to(motion, { pulse: 0, duration: 0.31, ease: "sine.out" }, 0.81);
  tl.to(motion, { dock: 1, duration: 0.91, ease: "fold" }, 0.98);
  tl.to(splash, { autoAlpha: 0, duration: 0.64, ease: "sine.inOut" }, 1.16);
  tl.to(one(root, "rim"), { autoAlpha: step === "code" ? 1 : 0.64, duration: 0.78, ease: "sine.out" }, 1.11);
  tl.to(named(root, "plate-deep", "plate-trim"), { autoAlpha: 1, duration: 0.29, ease: "sine.out" }, 0.89);
  tl.to(motion, { opening: 1, fold: 0.86, duration: 0.81, ease: "fold" }, 0.95);
  tl.to(motion, { fold: 0, duration: 0.39, ease: "land" }, 1.76);
  tl.to(deep, { autoAlpha: 0.45, duration: 0.41, ease: "sine.out" }, 1.74);
  tl.to(one(root, "hero"), { autoAlpha: 1, duration: 0.34, ease: "sine.out" }, 1.52);
  tl.to(titleLines(root, step), { yPercent: 0, autoAlpha: 1, duration: 0.46, stagger: 0.074, ease: "land" }, 1.54);
  tl.to(one(root, "rule"), { scaleX: 1, duration: 0.5, ease: "land" }, 1.67);
  tl.fromTo(one(root, "form"), { y: 13 }, { y: 0, autoAlpha: 1, duration: 0.46, ease: "land" }, 1.58);
  shine(tl, motion, 1.87);
  return tl;
}

/** Phone to code or back: the paper folds over, the field becomes the rail. */
export function switchTimeline(targets: StageTargets, to: FlowStep, onComplete: () => void): Timeline {
  const { gsap, root, motion, render } = targets;
  const toCode = to === "code";
  const value = toCode ? 1 : 0;
  const from = OTHER[to];
  const tl = gsap.timeline({ paused: true, onUpdate: render, onComplete });
  const deep = one(root, "plate-deep");

  tl.to(motion, { mode: toCode ? 1.04 : -0.055, fold: toCode ? 0.84 : -0.68, duration: toCode ? 0.48 : 0.4, ease: "fold" }, 0.012);
  tl.to(motion, { mode: value, fold: 0, duration: 0.58, ease: "land" }, toCode ? 0.492 : 0.412);
  tl.to(named(root, "plate-deep", "plate-trim"), { autoAlpha: 1, duration: 0.19, ease: "sine.out" }, 0.06);
  tl.to(deep, { autoAlpha: 0.45, duration: 0.36, ease: "sine.inOut" }, 0.65);
  tl.to(one(root, "rim"), { autoAlpha: toCode ? 1 : 0.64, duration: 0.59, ease: "sine.inOut" }, 0.14);

  const incoming = titleLines(root, to);
  incoming.forEach((line) => {
    if (Number(gsap.getProperty(line, "opacity")) < 0.03) gsap.set(line, { yPercent: 98, autoAlpha: 0 });
  });
  tl.to(titleLines(root, from), { yPercent: -96, autoAlpha: 0, duration: 0.3, stagger: 0.04, ease: "power2.in" }, 0.043);
  tl.to(incoming, { yPercent: 0, autoAlpha: 1, duration: 0.47, stagger: 0.057, ease: "land" }, toCode ? 0.43 : 0.38);
  tl.to(stepParts(root, from), { y: -8, autoAlpha: 0, duration: 0.29, ease: "power2.in" }, 0.09);
  tl.to(stepParts(root, to), { y: 0, autoAlpha: 1, duration: 0.43, ease: "land" }, toCode ? 0.44 : 0.34);
  tl.to(motion, { rail: value, duration: 0.61, ease: "land" }, toCode ? 0.3 : 0.13);

  const lines = all(root, "[data-af-digit-line]");
  tl.to(toCode ? lines : [...lines].reverse(), { autoAlpha: value, scaleY: value, duration: 0.34, stagger: 0.052, ease: "land" }, toCode ? 0.46 : 0.09);
  const digits = all(root, "[data-af-digit]");
  if (toCode) {
    tl.fromTo(digits, { opacity: 0.36, scaleY: 0.73 }, { opacity: 1, scaleY: 1, duration: 0.37, stagger: 0.041, ease: "land" }, 0.5);
  } else {
    tl.to([...digits].reverse(), { opacity: 0.36, scaleY: 0.73, duration: 0.25, stagger: 0.022, ease: "power2.in" }, 0.07);
  }
  shine(tl, motion, toCode ? 0.76 : 0.64);
  return tl;
}

/**
 * The code was accepted: the button confirms, the form clears and the paper
 * fills the screen in the trainee area's colour, the logo moving to where
 * the trainee area's first frame draws it (DashboardArrival).
 */
export function arrivalTimeline(targets: StageTargets, onComplete: () => void): Timeline {
  const { gsap, root, motion, render } = targets;
  const tl = gsap.timeline({ paused: true, onUpdate: render, onComplete });
  tl.to(all(root, '[data-af="button"] [data-step="code"]'), { y: -7, autoAlpha: 0, duration: 0.17, ease: "power2.in" }, 0);
  tl.to(one(root, "confirmed"), { autoAlpha: 1, duration: 0.19, ease: "land" }, 0.14);
  tl.to(one(root, "button-lit"), { autoAlpha: 1, duration: 0.22, ease: "land" }, 0.06);
  tl.to(named(root, "credential", "instructions", "credential-label", "meta", "feedback"), { autoAlpha: 0, y: 7, duration: 0.29, ease: "sine.inOut" }, 0.23);
  tl.to(one(root, "hero"), { autoAlpha: 0, y: -9, duration: 0.33, ease: "sine.inOut" }, 0.27);
  tl.to(named(root, "plate-deep", "plate-trim"), { autoAlpha: 1, duration: 0.3, ease: "sine.out" }, 0.32);
  tl.to(motion, { arrival: 1, fold: 0.62, duration: 0.73, ease: "fold" }, 0.32);
  tl.to(motion, { fold: 0, duration: 0.31, ease: "land" }, 1.05);
  tl.to(one(root, "form"), { autoAlpha: 0, y: 13, duration: 0.36, ease: "sine.inOut" }, 0.44);
  tl.to(one(root, "plate-home"), { autoAlpha: 1, duration: 0.5, ease: "sine.inOut" }, 0.86);
  // The paper now runs under the logo: hand it to the version drawn for light backgrounds.
  tl.to(all(root, "[data-af-piece]"), { autoAlpha: 0, duration: 0.35, ease: "sine.inOut" }, 0.62);
  tl.to(one(root, "brand-dark"), { autoAlpha: 1, duration: 0.35, ease: "sine.inOut" }, 0.62);
  return tl;
}
