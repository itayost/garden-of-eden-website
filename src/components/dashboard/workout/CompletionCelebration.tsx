"use client";

import { motion } from "framer-motion";
import { Trophy } from "lucide-react";

/**
 * The completed-session moment, in the trainee area's done tone (the level
 * card stays the only dark card); the spring entrance is the celebration
 * (no confetti library, no looping shimmer).
 * MotionConfig (reducedMotion="user") collapses it to a static card for
 * reduced-motion users.
 */

interface CompletionCelebrationProps {
  exerciseCount: number;
  totalSets: number;
  /** Sum of logged weights, when any were logged. */
  totalWeightKg: number | null;
}

export function CompletionCelebration({
  exerciseCount,
  totalSets,
  totalWeightKg,
}: CompletionCelebrationProps) {
  const parts = [`${exerciseCount} תרגילים`];
  if (totalSets > 0) parts.push(`${totalSets} סטים`);
  if (totalWeightKg !== null && totalWeightKg > 0)
    parts.push(`${totalWeightKg} ק"ג הורמו`);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.85, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 260, damping: 20 }}
      className="rounded-2xl border border-done-ink/15 bg-done px-4 py-6 text-center text-done-ink"
    >
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 15, delay: 0.15 }}
        className="flex justify-center"
        aria-hidden="true"
      >
        <span className="flex size-14 items-center justify-center rounded-2xl bg-white/70">
          <Trophy className="size-7" strokeWidth={1.75} />
        </span>
      </motion.div>
      <p className="mt-3 text-2xl font-extrabold">האימון הושלם!</p>
      <p className="mt-1 text-sm text-done-ink/80 tabular-nums">{parts.join(" · ")}</p>
    </motion.div>
  );
}
