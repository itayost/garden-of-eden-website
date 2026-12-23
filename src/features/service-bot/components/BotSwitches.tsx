"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Bot, SlidersHorizontal } from "lucide-react";
import { TopBarActions } from "@/components/layout/TopBarActions";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { setBotSwitchAction } from "../lib/actions/bot-switch";
import type { BotStatus, BotSwitchRow } from "../lib/bot/gate";

/** The bot in one line for Admins, with its switches behind a button (in the top bar on a phone). */
export function BotSwitches({ rows, line }: { rows: readonly BotSwitchRow[]; line: string }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const toggle = (row: BotSwitchRow, enabled: boolean) =>
    startTransition(async () => {
      const result = await setBotSwitchAction(row.branchId, enabled);
      if ("error" in result) toast.error(result.error);
    });

  return (
    <>
      <div className="ms-auto hidden shrink-0 items-center gap-3 lg:flex">
        <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
          <Bot className="size-4" aria-hidden="true" />
          {line}
        </span>
        <Button variant="outline" className="h-10 rounded-xl font-bold" onClick={() => setOpen(true)}>
          <SlidersHorizontal aria-hidden="true" />
          הגדרות הבוט
        </Button>
      </div>
      <TopBarActions>
        <Button
          variant="outline"
          aria-label={`הגדרות הבוט. ${line}`}
          className="size-11 rounded-xl px-0 has-[>svg]:px-0 lg:hidden"
          onClick={() => setOpen(true)}
        >
          <Bot aria-hidden="true" />
        </Button>
      </TopBarActions>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-full overflow-y-auto sm:max-w-md">
          <SheetHeader>
            <SheetTitle>הבוט עונה</SheetTitle>
            <SheetDescription>
              הבוט עונה כברירת מחדל. המתג הכללי עוצר הכל, ומתג סניף עוצר רק את השיחות של הסניף. ההודעות מחכות לצוות.
            </SheetDescription>
          </SheetHeader>
          <ul className="divide-y divide-forest/10 px-4 pb-6">
            {rows.map((row) => (
              <li key={row.branchId ?? "global"}>
                <label className="flex min-h-14 items-center justify-between gap-4 py-2">
                  <span className={cn("text-[15px]", row.branchId === null ? "font-bold" : "font-medium")}>
                    {row.label}
                    {row.branchId === null && (
                      <span className="block text-[13px] font-normal text-muted-foreground">כבוי: הבוט לא עונה לאף אחד</span>
                    )}
                  </span>
                  <Switch checked={row.enabled} disabled={pending} onCheckedChange={(on) => toggle(row, on)} />
                </label>
              </li>
            ))}
          </ul>
        </SheetContent>
      </Sheet>
    </>
  );
}

/** What stops the bot, wholly or in part; nothing while it answers everyone. */
export function BotStops({ stops }: { stops: BotStatus["stops"] }) {
  return stops.map((stop) => (
    <p
      key={stop.title}
      className={cn(
        "rounded-xl border px-3.5 py-2.5 text-sm",
        stop.tone === "danger"
          ? "border-destructive/30 bg-destructive/5 text-destructive"
          : "border-attention-border bg-attention text-attention-ink",
      )}
    >
      <strong>{stop.title}</strong> {stop.detail}
    </p>
  ));
}
