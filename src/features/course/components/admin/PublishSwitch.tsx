"use client";

import { useId } from "react";
import { NeedsLook } from "@/components/admin/lists/NeedsLook";
import { Switch } from "@/components/ui/switch";

interface PublishSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Why it cannot be published now; null when it can. */
  problem: string | null;
  /** What published means here. */
  hint: string;
  disabled?: boolean;
}

/** Published or a draft, with what stands in the way written under it. */
export function PublishSwitch({ checked, onChange, problem, hint, disabled }: PublishSwitchProps) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-3 border-t border-forest/10 pt-3.5">
      <label htmlFor={id} className="min-w-0 leading-snug">
        <span className="block font-semibold">{checked ? "מפורסם" : "טיוטה"}</span>
        {!checked && problem ? (
          <NeedsLook>{problem}</NeedsLook>
        ) : (
          <span className="block text-[13px] text-muted-foreground">{checked ? hint : "המתאמנים לא רואים"}</span>
        )}
      </label>
      <Switch id={id} checked={checked} onCheckedChange={onChange} disabled={disabled || (!checked && problem !== null)} />
    </div>
  );
}
