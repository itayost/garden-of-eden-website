"use client";

import { useEffect, useState, useTransition } from "react";
import { FileText } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { getReportStopAction, setReportStopAction } from "../../lib/actions/stop";

const SWITCH_ID = "weekly-report-stop";

/** The trainee page's switch for a family that asked not to get the Weekly report. */
export function ReportStopCard({ traineeId }: { traineeId: string }) {
  const [stopped, setStopped] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    let cancelled = false;
    getReportStopAction(traineeId)
      .then((result) => {
        if (cancelled) return;
        if ("error" in result) setError(result.error);
        else setStopped(result.stopped);
      })
      .catch(() => {
        if (!cancelled) setError("הטעינה נכשלה, רעננו את הדף");
      });
    return () => {
      cancelled = true;
    };
  }, [traineeId]);

  const change = (next: boolean) => {
    startTransition(async () => {
      const result = await setReportStopAction({ traineeId, stopped: next });
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      setStopped(next);
      toast.success(next ? "הדוח השבועי הופסק" : "הדוח השבועי יישלח שוב");
    });
  };

  return (
    <Card className="mt-6">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" aria-hidden="true" />
          דוח שבועי
        </CardTitle>
      </CardHeader>
      <CardContent>
        {error ? (
          <p className="text-sm text-destructive">{error}</p>
        ) : stopped === null ? (
          <Skeleton className="h-10 w-full" />
        ) : (
          <div className="flex items-center justify-between gap-4">
            <label htmlFor={SWITCH_ID} className="space-y-1">
              <span className="block text-sm font-medium">לא לשלוח דוח שבועי</span>
              <span className="block text-sm text-muted-foreground">
                כשההורה ביקש להפסיק. עוצר את הדוח ואת הודעת &quot;התגעגענו&quot;, להורה ולשחקן.
              </span>
            </label>
            <Switch id={SWITCH_ID} checked={stopped} onCheckedChange={change} disabled={pending} />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
