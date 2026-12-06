"use client";

import { cn } from "@/lib/utils";

interface ChipToggleProps {
  pressed: boolean;
  onToggle: () => void;
  children: React.ReactNode;
  disabled?: boolean;
  size?: "sm" | "md";
  className?: string;
}

/** A rounded on/off chip: a trainee to pick, a topic, a kind of event. */
export function ChipToggle({ pressed, onToggle, children, disabled, size = "md", className }: ChipToggleProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onToggle}
      className={cn(
        "inline-flex max-w-full items-center gap-1 rounded-full border text-start transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
        "disabled:cursor-not-allowed disabled:opacity-50",
        size === "sm" ? "min-h-10 px-3 py-1 text-sm" : "min-h-11 px-3.5 py-1.5 text-sm",
        pressed
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-card hover:bg-muted",
        className,
      )}
    >
      {children}
    </button>
  );
}
