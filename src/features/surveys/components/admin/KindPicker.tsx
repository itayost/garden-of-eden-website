"use client";

import { filterChipClass } from "@/components/admin/lists/FilterChips";
import type { QuestionKind } from "../../lib/types";
import { KIND_META, KIND_ORDER } from "./kind-meta";

/** What kind of answer a Question takes, all four in view. */
export function KindPicker({
  label,
  kind,
  onChange,
}: {
  /** For a screen reader: which Question it belongs to. */
  label: string;
  kind: QuestionKind;
  onChange: (kind: QuestionKind) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {KIND_ORDER.map((option) => {
        const { Icon, label: name } = KIND_META[option];
        return (
          <button
            key={option}
            type="button"
            aria-pressed={option === kind}
            onClick={() => option !== kind && onChange(option)}
            className={filterChipClass(option === kind)}
          >
            <Icon aria-hidden="true" className="size-4 text-muted-foreground" />
            {name}
          </button>
        );
      })}
    </div>
  );
}
