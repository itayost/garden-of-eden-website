import type { ReactNode } from "react";

import { BuilderErrors } from "./BuilderErrors";

interface EditorBarProps {
  /** What was refused; it takes the note's place, every reason on its own line. */
  errors: readonly string[];
  /** What to know before pressing, beside the buttons. */
  note?: ReactNode;
  children: ReactNode;
}

/** Held at the bottom of both editors: what still needs fixing, and the buttons that save. */
export function EditorBar({ errors, note, children }: EditorBarProps) {
  return (
    <div className="sticky bottom-3 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-forest/25 bg-card p-3 lg:ps-5">
      <div className="min-w-0 max-lg:w-full lg:flex-1">{errors.length > 0 ? <BuilderErrors errors={errors} /> : note}</div>
      <div className="flex gap-2 max-lg:w-full max-lg:[&>*]:flex-1">{children}</div>
    </div>
  );
}
