"use client";

import { Printer } from "lucide-react";
import { TOP_BAR_BUTTON_CLASS, TopBarActions } from "@/components/layout/TopBarActions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** The page's one action, in the top bar; on a phone the icon alone. */
export function PrintButton() {
  return (
    <TopBarActions>
      <Button
        type="button"
        variant="outline"
        onClick={() => window.print()}
        className={cn(TOP_BAR_BUTTON_CLASS, "max-lg:size-11 max-lg:px-0 print:hidden")}
        aria-label="הדפסה"
      >
        <Printer aria-hidden="true" />
        <span className="max-lg:hidden">הדפסה</span>
      </Button>
    </TopBarActions>
  );
}
