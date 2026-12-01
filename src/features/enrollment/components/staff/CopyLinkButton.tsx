"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

/** Copies a link and says so in place; this page may have no toaster. */
export function CopyLinkButton({ url, label }: { url: string; label: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setState("copied");
    } catch {
      setState("failed");
    }
  };
  return (
    <button
      type="button"
      onClick={copy}
      className="mt-2 inline-flex items-center gap-1 rounded-full border border-black/15 px-3 py-1 text-xs font-medium"
    >
      {state === "copied" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      {state === "copied" ? "הועתק" : state === "failed" ? "ההעתקה נכשלה" : label}
    </button>
  );
}
