"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { PlayerCard } from "@/features/player-page/components/PlayerCard";
import { israelDateStr } from "@/lib/utils/israel-time";
import { shortDateYear } from "@/lib/utils/iso-date";
import { saveSummary } from "../lib/actions";

interface SummaryCardProps {
  userId: string;
  summary: string;
  onChange: (summary: string) => void;
  /** When the saved summary was last written; null while none is saved. */
  savedAt: string | null;
  /** The starting text is the sent Weekly reports, not a saved summary. */
  fromWeeklyReports: boolean;
  onSaved: () => void;
}

export function SummaryCard({ userId, summary, onChange, savedAt, fromWeeklyReports, onSaved }: SummaryCardProps) {
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      const { error } = await saveSummary(userId, summary);
      if (error) {
        toast.error(error);
        return;
      }
      onSaved();
      toast.success("הסיכום נשמר בהצלחה");
    } catch (error) {
      console.error("Summary save failed:", error);
      toast.error("שמירת הסיכום נכשלה, נסו שוב");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section data-testid="report-summary">
      <PlayerCard
        title="סיכום"
        subtitle={
          !savedAt && fromWeeklyReports ? (
            <span data-testid="summary-from-weekly-reports">מתחיל מהדוחות השבועיים שנשלחו בתאריכים האלה</span>
          ) : undefined
        }
      >
        <Textarea
          aria-label="סיכום"
          value={summary}
          onChange={(e) => onChange(e.target.value)}
          placeholder="סיכום כללי על השחקן"
          rows={6}
          className="min-h-36 resize-y rounded-xl text-[15px] leading-relaxed"
          data-testid="summary-textarea"
        />
        <div className="flex flex-wrap items-center gap-3">
          <Button
            className="h-11 rounded-xl px-5 font-bold lg:h-10"
            onClick={save}
            disabled={saving || !summary.trim()}
            data-testid="save-summary"
          >
            {saving ? "שומר..." : "שמירת הסיכום"}
          </Button>
          {savedAt && (
            <span className="text-[13.5px] text-muted-foreground" data-testid="summary-updated-at">
              נשמר לאחרונה {shortDateYear(israelDateStr(savedAt))}
            </span>
          )}
        </div>
      </PlayerCard>
    </section>
  );
}
