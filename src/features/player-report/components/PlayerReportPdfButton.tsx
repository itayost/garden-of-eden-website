"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { ReportData } from "../types";
import type { ReportDraft } from "../lib/utils/report-draft";

interface PlayerReportPdfButtonProps {
  data: ReportData;
  draft: ReportDraft;
  /** The file reached the computer, with the draft as it was. */
  onDownloaded: () => void;
  className?: string;
  testId?: string;
}

export function PlayerReportPdfButton({
  data,
  draft: { strengths, weaknesses, socialSkills, summary },
  onDownloaded,
  className,
  testId,
}: PlayerReportPdfButtonProps) {
  const [generating, setGenerating] = useState(false);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const body = {
        profile: {
          full_name: data.profile.full_name,
          birthdate: data.profile.birthdate,
          position: data.profile.position,
          club: data.profile.club,
          created_at: data.profile.created_at,
          processed_avatar_url: data.profile.processed_avatar_url,
        },
        assessments: data.assessments,
        stats: data.stats,
        attendance: data.attendance
          ? { totalSessions: data.attendance.totalSessions, weeklyAverage: data.attendance.weeklyAverage }
          : null,
        summary,
        strengths: strengths.map((s) => s.text),
        weaknesses: weaknesses.map((w) => w.text),
        socialSkills: socialSkills.map((s) => s.text),
      };

      const response = await fetch("/api/player-report/pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const { error } = (await response.json()) as { error: string };
        toast.error(error ?? "שגיאה ביצירת ה-PDF");
        return;
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      const name = data.profile.full_name ?? "report";
      const date = new Date().toISOString().split("T")[0];
      link.download = `סיכום-שחקן-${name}-${date}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 200);
      onDownloaded();
    } catch (err) {
      console.error("[PlayerReportPdfButton] PDF generation failed:", err);
      toast.error("שגיאה ביצירת ה-PDF, נסו שוב");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <Button
      variant="brand"
      onClick={handleGenerate}
      disabled={generating}
      className={cn("rounded-xl font-bold", className)}
      data-testid={testId}
    >
      {generating ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Download aria-hidden="true" />}
      {generating ? "מכין את הקובץ..." : "הורדת PDF"}
    </Button>
  );
}
