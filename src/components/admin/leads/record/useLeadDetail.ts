"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { getLeadByIdAction } from "@/lib/actions/admin-leads";
import type { Lead, LeadContactLog, LeadFlowResponse, LeadSentMessage } from "@/types/leads";

interface LeadDetail {
  lead: Lead;
  contactLog: LeadContactLog[];
  sentMessages: LeadSentMessage[];
  flowResponses: LeadFlowResponse[];
}

/**
 * The open lead as it is now, with its history, read again after every write.
 * Mount with a key per lead: until the first answer the list's own row shows.
 */
export function useLeadDetail(row: Lead) {
  const [detail, setDetail] = useState<LeadDetail | null>(null);
  const [failed, setFailed] = useState(false);

  const read = useCallback(async () => {
    const result = await getLeadByIdAction(row.id).catch(() => ({ error: "שגיאה בטעינת פרטי ליד" }));
    if ("error" in result) {
      toast.error(result.error);
      return null;
    }
    return result.data;
  }, [row.id]);

  const reload = useCallback(async () => {
    const next = await read();
    if (next) setDetail(next);
    setFailed(next === null);
  }, [read]);

  useEffect(() => {
    let live = true;
    void read().then((next) => {
      if (!live) return;
      if (next) setDetail(next);
      else setFailed(true);
    });
    return () => {
      live = false;
    };
  }, [read]);

  // The list may have been read after the lead's own details, so the newer of the two shows.
  const lead = detail && detail.lead.updated_at >= row.updated_at ? detail.lead : row;
  return { lead, detail, failed, reload };
}
