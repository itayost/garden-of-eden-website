import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";

interface ToolButtonProps {
  /** What the button does, for assistive technology; the icon alone says nothing. */
  label: string;
  disabled?: boolean;
  /** Lets the list put focus back here after a move or a delete (see useFocusRestore). */
  focusId?: string;
  onClick: () => void;
  children: ReactNode;
}

/** A small icon-only button for moving or removing a row. */
export function ToolButton({ label, disabled = false, focusId, onClick, children }: ToolButtonProps) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="max-lg:h-11 max-lg:w-10"
      disabled={disabled}
      aria-label={label}
      data-focus-id={focusId}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}
