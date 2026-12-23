"use client";

import { useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Copy, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { DeleteConfirmDialog } from "@/components/admin/DeleteConfirmDialog";
import {
  deleteTemplateAction,
  duplicateTemplateAction,
} from "@/lib/actions/session-templates";
import { formatDate } from "@/lib/utils/date";
import { ChipCount, FILTER_CHIP_ROW_CLASS, filterChipClass } from "@/components/admin/lists/FilterChips";
import type { SessionTemplateKind, SessionTemplateSummary } from "@/types/session-template";

const KINDS = {
  session: {
    label: "אימונים",
    href: "/admin/workouts/templates",
    copied: "התבנית שוכפלה",
    copy: "שכפול התבנית",
    remove: "מחיקת התבנית",
    removeAbout: "פעולה זו תמחק את התבנית לצמיתות. אימונים שנבנו ממנה בעבר לא יושפעו.",
    removed: "התבנית נמחקה",
    removeFailed: "שגיאה במחיקת התבנית",
    none: "אין תבניות אימון עדיין.",
    how: 'בונים אימון למתאמן ולוחצים "שמירה כתבנית" כדי ליצור אחת.',
  },
  block: {
    label: "בלוקים",
    href: "/admin/workouts/templates?kind=block",
    copied: "הבלוק שוכפל",
    copy: "שכפול הבלוק",
    remove: "מחיקת הבלוק",
    removeAbout: "פעולה זו תמחק את הבלוק השמור לצמיתות. אימונים שהוא נוסף אליהם לא יושפעו.",
    removed: "הבלוק נמחק",
    removeFailed: "שגיאה במחיקת הבלוק",
    none: "אין בלוקים שמורים עדיין.",
    how: 'בתפריט של בלוק באימון לוחצים "שמירה כבלוק לשימוש חוזר".',
  },
} as const;

interface TemplateCardProps {
  template: SessionTemplateSummary;
  onRefresh: () => void;
}

function TemplateCard({ template, onRefresh }: TemplateCardProps) {
  const words = KINDS[template.kind];
  const [duplicating, startDuplicate] = useTransition();

  const handleDuplicate = () => {
    startDuplicate(async () => {
      const result = await duplicateTemplateAction(template.id);
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success(words.copied);
      onRefresh();
    });
  };

  return (
    <div className="flex items-center justify-between gap-4 rounded-lg border p-4">
      <div className="min-w-0 flex-1">
        <Link
          href={`/admin/workouts/templates/${template.id}`}
          className="block truncate text-base font-semibold text-primary hover:underline"
        >
          {template.name}
        </Link>
        <p className="mt-0.5 text-sm text-muted-foreground">
          {template.exerciseCount === 1 ? "תרגיל אחד" : `${template.exerciseCount} תרגילים`} · {template.createdByName} ·{" "}
          {formatDate(template.updatedAt)}
        </p>
        {template.description && (
          <p className="mt-1 truncate text-sm text-muted-foreground">
            {template.description}
          </p>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleDuplicate}
          disabled={duplicating}
          aria-label={words.copy}
        >
          {duplicating ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Copy className="h-4 w-4" />
          )}
          <span className="ms-1 hidden sm:inline">שכפל</span>
        </Button>

        <DeleteConfirmDialog
          title={`${words.remove}: ${template.name}`}
          description={words.removeAbout}
          successMessage={words.removed}
          errorMessage={words.removeFailed}
          onDelete={() => deleteTemplateAction(template.id)}
          onSuccess={onRefresh}
          trigger={
            <Button variant="ghost" size="sm" aria-label={words.remove}>
              <span className="text-sm text-destructive">מחק</span>
            </Button>
          }
        />
      </div>
    </div>
  );
}

interface SessionTemplateListProps {
  templates: SessionTemplateSummary[];
  /** Which list is open: whole sessions, or the blocks kept for reuse. */
  kind: SessionTemplateKind;
}

/**
 * The templates tab: whole sessions, and the blocks kept for reuse.
 *
 * There is no "new template" button on purpose: both are born from a real
 * session a trainer composed for a real trainee, in the session builder. Starting from an empty form here would just be a second,
 * worse builder.
 */
export function SessionTemplateList({ templates, kind }: SessionTemplateListProps) {
  const router = useRouter();
  const refresh = () => router.refresh();
  const shown = templates.filter((template) => template.kind === kind);

  return (
    <div className="space-y-4">
      <nav aria-label="סוג התבנית" className={FILTER_CHIP_ROW_CLASS}>
        {(["session", "block"] as const).map((key) => (
          <Link key={key} href={KINDS[key].href} aria-current={key === kind ? "page" : undefined} className={filterChipClass(key === kind)}>
            {KINDS[key].label}
            <ChipCount>{templates.filter((template) => template.kind === key).length}</ChipCount>
          </Link>
        ))}
      </nav>

      {shown.length === 0 ? (
        <div className="py-12 text-center text-muted-foreground">
          <p>{KINDS[kind].none}</p>
          <p className="mt-1 text-sm">{KINDS[kind].how}</p>
        </div>
      ) : (
        <div className="space-y-2">
          {shown.map((template) => (
            <TemplateCard
              key={template.id}
              template={template}
              onRefresh={refresh}
            />
          ))}
        </div>
      )}
    </div>
  );
}
