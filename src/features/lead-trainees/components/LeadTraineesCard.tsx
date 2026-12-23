"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  getLeadTraineesAction,
  linkLeadTraineeAction,
  unlinkLeadTraineeAction,
} from "../lib/actions/lead-trainees";
import type { LeadTrainees } from "../lib/queries";
import { LinkedTraineeRow } from "./LinkedTraineeRow";
import { TraineeLinkSearch } from "./TraineeLinkSearch";

interface LeadTraineesCardProps {
  readonly leadId: string;
}

/**
 * The trainee a lead became, on the lead's sheet: who is linked, a search to
 * link by hand, and unlink. Mounted with a key per lead, so it loads afresh.
 */
export function LeadTraineesCard({ leadId }: LeadTraineesCardProps) {
  const router = useRouter();
  const [state, setState] = useState<LeadTrainees | { error: string } | null>(null);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    () =>
      getLeadTraineesAction(leadId)
        .then((result) => ("error" in result ? { error: result.error } : result.data))
        .catch(() => ({ error: "שגיאה בטעינת המתאמן המקושר" })),
    [leadId],
  );

  useEffect(() => {
    let live = true;
    load().then((next) => {
      if (live) setState(next);
    });
    return () => {
      live = false;
    };
  }, [load]);

  const write = async (action: () => Promise<{ success: true } | { error: string }>, done: string) => {
    setBusy(true);
    try {
      const result = await action();
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success(done);
      setAdding(false);
      setState(await load());
      router.refresh();
    } catch {
      toast.error("הפעולה נכשלה, נסו שוב");
    } finally {
      setBusy(false);
    }
  };

  const link = (profileId: string) => write(() => linkLeadTraineeAction(leadId, profileId), "המתאמן קושר לליד");
  const unlink = (profileId: string) => write(() => unlinkLeadTraineeAction(leadId, profileId), "הקישור נותק");

  return (
    <section aria-label="מתאמן מקושר" className="space-y-2 border-t border-forest/10 pt-4">
      <h3 className="text-[15px] font-bold">מתאמן מקושר</h3>
      {state === null ? (
        <Skeleton className="h-10 w-full" />
      ) : "error" in state ? (
        <p role="alert" className="text-sm text-destructive">{state.error}</p>
      ) : (
        <>
          {state.linked.length > 0 ? (
            <ul className="divide-y divide-forest/10">
              {state.linked.map((trainee) => (
                <LinkedTraineeRow key={trainee.profileId} trainee={trainee} busy={busy} onUnlink={() => unlink(trainee.profileId)} />
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">אין מתאמן שרשום עם הטלפון של הליד.</p>
          )}
          {adding ? (
            <TraineeLinkSearch
              suggestions={state.suggestions}
              linkedIds={state.linked.map(({ profileId }) => profileId)}
              busy={busy}
              onPick={link}
              onCancel={() => setAdding(false)}
            />
          ) : (
            <Button type="button" variant="outline" className="h-11 rounded-xl lg:h-10" onClick={() => setAdding(true)}>
              {state.linked.length > 0 ? "קישור מתאמן נוסף" : "קישור למתאמן"}
            </Button>
          )}
        </>
      )}
    </section>
  );
}
