"use client";

import { useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getTemplateAction } from "@/lib/actions/session-templates";
import { templateToBuilderRows } from "@/lib/utils/session-import";
import { rowSummary } from "@/features/workouts/components/blocks/ExerciseRow";
import { blockLetter } from "@/lib/workouts/blocks";
import { allRows, toBuilderBlocks, type BuilderBlock } from "@/lib/workouts/builder-blocks";
import type { SessionTemplateKind, SessionTemplateSummary } from "@/types/session-template";

interface CopyFromTemplateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  templates: SessionTemplateSummary[];
  onImport: (blocks: BuilderBlock[]) => void;
  /** What is listed: whole sessions, or the blocks kept for reuse. */
  kind?: SessionTemplateKind;
}

const WORDS = {
  session: {
    title: "העתקה מתבנית",
    about: "תבנית אימון שמורה תיובא כנקודת התחלה, ואפשר לערוך ממנה.",
    field: "תבנית",
    pick: "בחירת תבנית",
  },
  block: {
    title: "הוספת בלוק שמור",
    about: "הבלוק נוסף בסוף האימון, ואפשר לערוך אותו.",
    field: "בלוק",
    pick: "בחירת בלוק",
  },
} as const;

/**
 * Loads a saved session template into the builder as a starting point.
 *
 * Same shape as CopyFromProgramDialog: the template loads on selection so the
 * trainer SEES the exercises that will land before confirming — no blind
 * imports. Unlike a program week, the rows come back with their numeric
 * targets and machine profiles intact.
 */
export function CopyFromTemplateDialog({
  open,
  onOpenChange,
  templates,
  onImport,
  kind = "session",
}: CopyFromTemplateDialogProps) {
  const [templateId, setTemplateId] = useState<string>("");
  const [preview, setPreview] = useState<BuilderBlock[]>([]);
  const [loading, setLoading] = useState(false);
  // Guards against a slow earlier fetch landing after a fast later one and
  // overwriting the preview with the WRONG template's exercises.
  const requestedIdRef = useRef<string>("");

  const handleTemplateChange = async (value: string) => {
    setTemplateId(value);
    setPreview([]);
    setLoading(true);
    requestedIdRef.current = value;
    try {
      const result = await getTemplateAction(value);
      // A newer selection superseded this request — drop the response.
      if (requestedIdRef.current !== value) return;
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      if (!result.data) {
        toast.error("התבנית לא נמצאה");
        return;
      }
      setPreview(toBuilderBlocks(result.data.blocks, templateToBuilderRows(result.data)));
    } catch {
      if (requestedIdRef.current === value) toast.error("שגיאה בטעינת התבנית");
    } finally {
      if (requestedIdRef.current === value) setLoading(false);
    }
  };

  const words = WORDS[kind];
  const count = allRows(preview).length;

  const handleImport = () => {
    if (count === 0) {
      toast.error("אין תרגילים בתבנית הזו");
      return;
    }
    onImport(preview);
    toast.success(`יובאו ${count} תרגילים`);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{words.title}</DialogTitle>
          <DialogDescription>{words.about}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor={`copy-${kind}`}>{words.field}</Label>
            <Select value={templateId} onValueChange={handleTemplateChange}>
              <SelectTrigger id={`copy-${kind}`}>
                <SelectValue placeholder={words.pick} />
              </SelectTrigger>
              <SelectContent>
                {templates.map((template) => (
                  <SelectItem key={template.id} value={template.id}>
                    {template.name} ({template.exerciseCount})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {loading && (
            <div role="status" className="flex items-center justify-center py-6">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" aria-hidden="true" />
              <span className="sr-only">טוען...</span>
            </div>
          )}

          {count > 0 && (
            <div className="max-h-52 space-y-0 overflow-y-auto rounded-md border">
              {preview.flatMap((block, b) =>
                block.rows.map((row, r) => (
                  <div
                    key={row.key}
                    className="flex items-baseline justify-between gap-2 border-b px-3 py-2 text-sm last:border-b-0"
                  >
                    <span className="min-w-0 truncate">
                      <span dir="ltr" className="text-muted-foreground tabular-nums">
                        {preview.length > 1 ? `${blockLetter(b)}${r + 1}` : r + 1}
                      </span>{" "}
                      {row.exerciseName}
                    </span>
                    <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{rowSummary(row, block.type)}</span>
                  </div>
                )),
              )}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              ביטול
            </Button>
            <Button onClick={handleImport} disabled={loading || count === 0}>
              ייבוא {count > 0 ? `(${count})` : ""}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
