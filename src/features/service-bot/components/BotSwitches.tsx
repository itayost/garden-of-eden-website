"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Bot } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { setBotSwitchAction } from "../lib/actions/bot-switch";
import type { BotSwitchRow } from "../lib/bot/gate";

/** The bot's switches, for Admins: global, then one per branch. */
export function BotSwitches({ rows, notes }: { rows: readonly BotSwitchRow[]; notes: readonly string[] }) {
  const [pending, startTransition] = useTransition();
  const toggle = (row: BotSwitchRow, enabled: boolean) =>
    startTransition(async () => {
      const result = await setBotSwitchAction(row.branchId, enabled);
      if ("error" in result) toast.error(result.error);
    });
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Bot className="size-4" aria-hidden />
          הבוט עונה
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap gap-x-6 gap-y-3">
          {rows.map((row) => (
            <label key={row.branchId ?? "global"} className="flex items-center gap-2 text-sm">
              <Switch checked={row.enabled} disabled={pending} onCheckedChange={(on) => toggle(row, on)} />
              {row.label}
            </label>
          ))}
        </div>
        {notes.map((note) => (
          <p key={note} className="text-xs text-muted-foreground">
            {note}
          </p>
        ))}
      </CardContent>
    </Card>
  );
}
