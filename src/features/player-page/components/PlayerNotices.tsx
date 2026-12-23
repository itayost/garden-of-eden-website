import type { ReactNode } from "react";
import { HeartPulse, Stethoscope, type LucideIcon } from "lucide-react";
import { OpenTabLink } from "./PlayerTabs";

function Notice({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <div
      role="note"
      className="flex items-center gap-3 rounded-[14px] border border-attention-border bg-attention px-4 py-3 text-[14.5px] text-attention-ink"
    >
      <Icon className="size-5 shrink-0" aria-hidden="true" />
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4">{children}</div>
    </div>
  );
}

/** What anyone opening the page must see first: medical limits, and an intake waiting for a doctor. */
export function PlayerNotices({ medicalNotes, waitingDoctor }: { medicalNotes: string | null; waitingDoctor: boolean }) {
  if (!medicalNotes && !waitingDoctor) return null;
  return (
    <div className="flex flex-col gap-2">
      {waitingDoctor && (
        <Notice icon={Stethoscope}>
          <strong className="font-bold">לא מתחילים לפני אישור רופא</strong>
          <OpenTabLink tab="details" className="text-attention-ink decoration-attention-ink/40 hover:decoration-attention-ink">
            לשאלון הקליטה
          </OpenTabLink>
        </Notice>
      )}
      {medicalNotes && (
        <Notice icon={HeartPulse}>
          <p className="min-w-0 whitespace-pre-line break-words">
            <strong className="font-bold">מגבלות רפואיות:</strong> {medicalNotes}
          </p>
        </Notice>
      )}
    </div>
  );
}
