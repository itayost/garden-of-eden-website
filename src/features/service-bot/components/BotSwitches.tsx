"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { setBotSwitchAction } from "../lib/actions/bot-switch";

export interface SwitchRow {
  /** null: the global switch. */
  readonly branchId: string | null;
  readonly label: string;
  readonly enabled: boolean;
}

/** Admins only. The bot answers a conversation only while the global switch and its branch's are on. */
export function BotSwitches({ rows }: { rows: readonly SwitchRow[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const toggle = (branchId: string | null, enabled: boolean) =>
    startTransition(async () => {
      const result = await setBotSwitchAction(branchId, enabled);
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      router.refresh();
    });

  return (
    <details className="rounded-lg border bg-card px-4 py-3 text-sm">
      <summary className="cursor-pointer font-medium">הגדרות הבוט</summary>
      <p className="mt-2 text-muted-foreground">הבוט עונה רק כשהמתג הכללי ומתג הסניף של השיחה דלוקים.</p>
      <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-3">
        {rows.map((row) => {
          const id = `bot-switch-${row.branchId ?? "all"}`;
          return (
            <li key={id} className="flex items-center gap-2">
              <Switch
                id={id}
                checked={row.enabled}
                disabled={pending}
                onCheckedChange={(checked) => toggle(row.branchId, checked)}
              />
              <Label htmlFor={id}>{row.label}</Label>
            </li>
          );
        })}
      </ul>
    </details>
  );
}
