"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";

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
    <Button type="button" variant="soft" onClick={copy} className="mt-2 h-11 rounded-xl px-4 text-[14.5px] font-semibold">
      {state === "copied" ? <Check className="size-[18px]" aria-hidden /> : <Copy className="size-[18px]" aria-hidden />}
      <span aria-live="polite">{state === "copied" ? "הועתק" : state === "failed" ? "ההעתקה נכשלה" : label}</span>
    </Button>
  );
}
