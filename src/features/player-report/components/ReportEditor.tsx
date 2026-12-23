"use client";

import { useMemo, useState, useTransition } from "react";
import dynamic from "next/dynamic";
import { Info, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { PersonHeader } from "@/components/admin/lists/PersonHeader";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { PlayerCard } from "@/features/player-page/components/PlayerCard";
import { getReportData } from "../lib/actions";
import { progressGroups } from "../lib/utils/progress-series";
import { draftOf, wouldLose, type BulletList, type ReportDraft } from "../lib/utils/report-draft";
import type { ReportData } from "../types";
import { BulletColumn } from "./BulletColumn";
import { FileDetailsCard } from "./FileDetailsCard";
import { PlayerReportPdfButton } from "./PlayerReportPdfButton";
import { ProgressCard } from "./ProgressCard";
import { ReportAssessmentsCard } from "./ReportAssessmentsCard";
import { SummaryCard } from "./SummaryCard";

const RadarStatsChart = dynamic(
  () => import("@/features/progress-charts/components/RadarStatsChart").then((m) => m.RadarStatsChart),
  { ssr: false, loading: () => <Skeleton className="h-[230px]" /> },
);

const LISTS: { key: BulletList; title: string; testId: string }[] = [
  { key: "strengths", title: "נקודות חוזקה", testId: "strengths" },
  { key: "weaknesses", title: "מיקוד לשיפור", testId: "weaknesses" },
  { key: "socialSkills", title: "כישורים חברתיים", testId: "social-skills" },
];

interface ReportEditorProps {
  initialData: ReportData;
  userId: string;
  initialFromDate: string;
  initialToDate: string;
}

/** The player summary: what staff write, what the file takes from the system, and the file itself. */
export function ReportEditor({ initialData, userId, initialFromDate, initialToDate }: ReportEditorProps) {
  const [data, setData] = useState(initialData);
  const [fromDate, setFromDate] = useState(initialFromDate);
  const [toDate, setToDate] = useState(initialToDate);
  const [draft, setDraft] = useState<ReportDraft>(() => draftOf(initialData));
  // The text as loaded, saved or downloaded: what a reload does not lose.
  const [kept, setKept] = useState(draft);
  const [savedAt, setSavedAt] = useState(initialData.latestSummary?.updated_at ?? null);
  // Remounts the lists after a reload, so no line stays open on text that is gone.
  const [loads, setLoads] = useState(0);
  const [asking, setAsking] = useState(false);
  const [isPending, startTransition] = useTransition();
  const groups = useMemo(() => progressGroups(data.assessments, data.ratingHistory), [data]);

  const reload = () =>
    startTransition(async () => {
      const { data: fresh, error } = await getReportData(userId, fromDate, toDate);
      if (error || !fresh) {
        toast.error(error ?? "טעינת הנתונים נכשלה, נסו שוב");
        return;
      }
      const start = draftOf(fresh);
      setData(fresh);
      setDraft(start);
      setKept(start);
      setSavedAt(fresh.latestSummary?.updated_at ?? null);
      setLoads((count) => count + 1);
    });

  const pdfButton = (className: string, testId?: string) => (
    <PlayerReportPdfButton data={data} draft={draft} onDownloaded={() => setKept(draft)} className={className} testId={testId} />
  );

  return (
    <div className="max-lg:pb-20" data-testid="report-editor">
      <div className="z-20 bg-background lg:sticky lg:top-14 lg:-mx-4 lg:px-4 lg:pb-4 lg:pt-2">
        <PersonHeader
          person={data.profile}
          back={{ href: `/admin/users/${userId}`, label: "דף השחקן" }}
          subtitle="סיכום שחקן"
          actions={
            <>
              <form
                className="flex flex-wrap items-center gap-2 max-lg:w-full"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (wouldLose(draft, kept)) setAsking(true);
                  else reload();
                }}
              >
                <Label htmlFor="fromDate" className="sr-only">
                  מתאריך
                </Label>
                <Input
                  id="fromDate"
                  type="date"
                  required
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="h-11 rounded-xl border-forest/15 bg-card max-lg:min-w-0 max-lg:flex-1 lg:h-10 lg:w-36"
                />
                <Label htmlFor="toDate" className="text-sm font-normal text-muted-foreground">
                  עד
                </Label>
                <Input
                  id="toDate"
                  type="date"
                  required
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="h-11 rounded-xl border-forest/15 bg-card max-lg:min-w-0 max-lg:flex-1 lg:h-10 lg:w-36"
                />
                <Button
                  type="submit"
                  variant="secondary"
                  disabled={isPending}
                  className="h-11 rounded-xl font-bold max-lg:w-full lg:h-10"
                  data-testid="update-date-range"
                >
                  {isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
                  עדכון
                </Button>
              </form>
              {pdfButton("hidden h-10 lg:inline-flex", "download-pdf")}
            </>
          }
        />
      </div>

      <div
        className="mt-4 grid items-start gap-4 lg:mt-2 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-6"
        aria-busy={isPending}
      >
        <div className="min-w-0 space-y-4 lg:space-y-6">
          <SummaryCard
            userId={userId}
            summary={draft.summary}
            onChange={(summary) => setDraft((now) => ({ ...now, summary }))}
            savedAt={savedAt}
            fromWeeklyReports={!data.latestSummary && data.weeklySummary !== ""}
            onSaved={() => {
              setSavedAt(new Date().toISOString());
              setKept((now) => ({ ...now, summary: draft.summary }));
            }}
          />

          <PlayerCard title="נקודות לקובץ">
            <div key={loads} className="grid gap-5 lg:grid-cols-3 lg:gap-6">
              {LISTS.map(({ key, title, testId }) => (
                <BulletColumn
                  key={key}
                  title={title}
                  items={draft[key]}
                  onChange={(items) => setDraft((now) => ({ ...now, [key]: items }))}
                  testIdPrefix={testId}
                />
              ))}
            </div>
            <p className="flex gap-2 text-[13.5px] text-muted-foreground">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              הרשימות נכנסות רק לקובץ. הן לא נשמרות במערכת, אז כדאי להוריד לפני שיוצאים.
            </p>
          </PlayerCard>

          <ReportAssessmentsCard assessments={data.assessments} />
        </div>

        <div className="min-w-0 space-y-4 lg:space-y-6">
          {data.stats && (
            <PlayerCard
              title="דירוג שחקן"
              end={
                <span className="font-[family-name:var(--font-bebas)] text-[32px] leading-none tabular-nums">
                  {data.stats.overall_rating ?? "-"}
                </span>
              }
            >
              <RadarStatsChart stats={data.stats} height={230} showValues />
            </PlayerCard>
          )}
          <ProgressCard groups={groups} />
          <FileDetailsCard profile={data.profile} attendance={data.attendance} />
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-forest/10 bg-card p-3 pb-[max(env(safe-area-inset-bottom),0.75rem)] lg:hidden">
        {pdfButton("h-11 w-full")}
      </div>

      <AlertDialog open={asking} onOpenChange={setAsking}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>לעדכן את התאריכים?</AlertDialogTitle>
            <AlertDialogDescription>
              ערכתם את הסיכום או את הנקודות ועדיין לא הורדתם קובץ. עדכון התאריכים ימלא אותם מחדש, והעריכות יימחקו.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>ביטול</AlertDialogCancel>
            <AlertDialogAction onClick={reload}>עדכון ומחיקת העריכות</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
