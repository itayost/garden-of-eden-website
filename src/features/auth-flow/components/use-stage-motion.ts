"use client";

import { useCallback, useRef } from "react";
import { gsap } from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import { useGSAP } from "@gsap/react";
import type { FlowStep } from "../lib/flow";
import { INITIAL_STAGE, stageLayout, type StageDims, type StageMotion } from "../lib/stage-geometry";
import {
  arrivalTimeline,
  openingTimeline,
  resetStage,
  switchTimeline,
  type StageTargets,
} from "../lib/timelines";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP, MotionPathPlugin, CustomEase);
  CustomEase.create("land", ".18,.72,.23,1");
  CustomEase.create("fold", ".46,.02,.20,1");
}

/** The full opening plays once per browser session; later visits start docked. */
const INTRO_SEEN_KEY = "goe_auth_intro_seen";

export type StageRefs = {
  root: React.RefObject<HTMLElement | null>;
  brand: React.RefObject<HTMLDivElement | null>;
  paper: React.RefObject<HTMLDivElement | null>;
  trim: React.RefObject<HTMLDivElement | null>;
  deep: React.RefObject<HTMLDivElement | null>;
  hero: React.RefObject<HTMLElement | null>;
  form: React.RefObject<HTMLElement | null>;
  credential: React.RefObject<HTMLDivElement | null>;
  instructions: React.RefObject<HTMLDivElement | null>;
  button: React.RefObject<HTMLButtonElement | null>;
};

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function introSeen(): boolean {
  try {
    return sessionStorage.getItem(INTRO_SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

function markIntroSeen() {
  try {
    sessionStorage.setItem(INTRO_SEEN_KEY, "1");
  } catch {
    // Private mode without storage: the opening simply plays again.
  }
}

/**
 * Drives the stage: measures it, draws stageLayout() into the moving
 * elements each frame, and plays the opening, step switches and arrival.
 * Reduced motion jumps every timeline to its end.
 */
export function useStageMotion(initialStep: FlowStep) {
  const refs: StageRefs = {
    root: useRef<HTMLElement>(null),
    brand: useRef<HTMLDivElement>(null),
    paper: useRef<HTMLDivElement>(null),
    trim: useRef<HTMLDivElement>(null),
    deep: useRef<HTMLDivElement>(null),
    hero: useRef<HTMLElement>(null),
    form: useRef<HTMLElement>(null),
    credential: useRef<HTMLDivElement>(null),
    instructions: useRef<HTMLDivElement>(null),
    button: useRef<HTMLButtonElement>(null),
  };
  const motion = useRef<StageMotion>({ ...INITIAL_STAGE });
  const dims = useRef<StageDims>({ width: 0, height: 0, logoW: 0, logoH: 0 });
  const current = useRef<gsap.core.Timeline | null>(null);

  const render = useCallback(() => {
    const layout = stageLayout(motion.current, dims.current);
    if (!layout) return;
    const { brand, paper, trim, deep, hero, form, credential, instructions, button } = refs;
    if (brand.current) brand.current.style.transform = layout.brandTransform;
    if (paper.current) paper.current.style.clipPath = layout.paperClip;
    if (trim.current) trim.current.style.clipPath = layout.trimClip;
    if (deep.current) deep.current.style.clipPath = layout.deepClip;
    if (hero.current) {
      hero.current.style.top = layout.heroTop;
      hero.current.style.insetInlineEnd = layout.heroInsetEnd;
    }
    if (form.current) {
      form.current.style.width = layout.formWidth;
      form.current.style.top = layout.formTop;
    }
    if (credential.current) {
      credential.current.style.height = layout.credentialHeight;
      credential.current.style.setProperty("--rail-shape", layout.railShape);
      credential.current.style.setProperty("--stroke", layout.stroke);
    }
    if (instructions.current) instructions.current.style.height = layout.instructionsHeight;
    if (button.current) button.current.style.setProperty("--shine", layout.shine);
    // refs is rebuilt each render but every entry is a stable ref object.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const measure = useCallback(() => {
    const root = refs.root.current;
    const brand = refs.brand.current;
    if (!root || !brand) return;
    dims.current = {
      width: root.clientWidth,
      height: root.clientHeight,
      logoW: brand.offsetWidth,
      logoH: brand.offsetHeight,
    };
    render();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [render]);

  const targets = useCallback((): StageTargets | null => {
    const root = refs.root.current;
    return root ? { gsap, root, motion: motion.current, render } : null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [render]);

  const play = useCallback((tl: gsap.core.Timeline) => {
    current.current = tl;
    if (prefersReducedMotion()) tl.progress(1).pause();
    else tl.play();
  }, []);

  const { contextSafe } = useGSAP(
    () => {
      const stage = targets();
      if (!stage) return;
      measure();
      resetStage(stage, initialStep);
      const opening = openingTimeline(stage, initialStep, markIntroSeen);
      current.current = opening;
      if (introSeen() || prefersReducedMotion()) opening.progress(1).pause();
      else opening.play();
      stage.root.dataset.ready = "";

      const observer = new ResizeObserver(measure);
      observer.observe(stage.root);
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
      const settle = () => {
        if (reduced.matches) current.current?.progress(1).pause();
      };
      reduced.addEventListener("change", settle);
      return () => {
        observer.disconnect();
        reduced.removeEventListener("change", settle);
      };
    },
    { scope: refs.root },
  );

  /** Move the stage to `step`; `onDone` runs once it has settled. */
  const switchTo = contextSafe((step: FlowStep, onDone?: () => void) => {
    const stage = targets();
    if (!stage) return;
    current.current?.progress(1).kill();
    play(switchTimeline(stage, step, () => onDone?.()));
  });

  /** The code was accepted: fill the screen, then `onDone` navigates. */
  const arrive = contextSafe((onDone: () => void) => {
    const stage = targets();
    if (!stage) {
      onDone();
      return;
    }
    current.current?.progress(1).kill();
    play(arrivalTimeline(stage, onDone));
  });

  return { refs, switchTo, arrive };
}
