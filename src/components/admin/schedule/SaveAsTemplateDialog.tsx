"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createTemplateAction } from "@/lib/actions/session-templates";
import { MAX_BLOCK_NAME } from "@/lib/workouts/blocks";
import { allRows, blocksToInput, type BuilderBlock } from "@/lib/workouts/builder-blocks";
import type { SessionTemplateKind } from "@/types/session-template";

interface SaveAsTemplateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The session's blocks, or the one block being kept. */
  blocks: BuilderBlock[];
  /** Prefills the name, so the common case is one confirm. */
  defaultName: string;
  kind?: SessionTemplateKind;
}

const WORDS = {
  session: {
    title: "שמירה כתבנית",
    about: "האימון יישמר כתבנית שאפשר לטעון לכל מתאמן אחר. שמירת התבנית אינה שומרת את האימון עצמו.",
    name: "שם התבנית",
    example: "למשל: פלג גוף עליון א",
    use: "למי התבנית מתאימה, מתי להשתמש בה",
    missing: "יש להזין שם לתבנית",
    saved: "התבנית נשמרה",
    failed: "שגיאה בשמירת התבנית",
    maxName: 100,
  },
  block: {
    title: "שמירת הבלוק לשימוש חוזר",
    about: 'הבלוק יחכה תחת "בלוק שמור" בכל אימון ותבנית. השמירה אינה שומרת את האימון עצמו.',
    name: "שם הבלוק",
    example: "למשל: חימום ירך",
    use: "למי הבלוק מתאים, מתי להשתמש בו",
    missing: "יש להזין שם לבלוק",
    saved: "הבלוק נשמר",
    failed: "שגיאה בשמירת הבלוק",
    maxName: MAX_BLOCK_NAME,
  },
} as const;

/**
 * Saves the session the trainer just composed as a named, reusable template.
 *
 * It saves the CURRENT rows, edits included — not what was last persisted to
 * the session — so the preview list below the name is the contract: this is
 * exactly what will be stored.
 */
export function SaveAsTemplateDialog({
  open,
  onOpenChange,
  blocks,
  defaultName,
  kind = "session",
}: SaveAsTemplateDialogProps) {
  const router = useRouter();
  const [name, setName] = useState(defaultName);
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  const words = WORDS[kind];
  const rows = allRows(blocks);

  const handleSave = async () => {
    if (!name.trim()) {
      toast.error(words.missing);
      return;
    }
    setSaving(true);
    try {
      const result = await createTemplateAction({
        name,
        description,
        kind,
        // A kept block carries the name it is kept under into every session.
        ...blocksToInput(kind === "block" ? blocks.map((block) => ({ ...block, name })) : blocks),
      });
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success(words.saved);
      onOpenChange(false);
      setDescription("");
      router.refresh();
    } catch {
      toast.error(words.failed);
    } finally {
      setSaving(false);
    }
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
            <Label htmlFor="template-name">{words.name}</Label>
            <Input
              id="template-name"
              value={name}
              maxLength={words.maxName}
              onChange={(event) => setName(event.target.value)}
              placeholder={words.example}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="template-description">תיאור (לא חובה)</Label>
            <Textarea
              id="template-description"
              value={description}
              maxLength={300}
              rows={2}
              onChange={(event) => setDescription(event.target.value)}
              placeholder={words.use}
            />
          </div>

          <div className="space-y-1">
            <p className="text-sm font-medium">
              {rows.length === 1 ? "תרגיל אחד יישמר" : `${rows.length} תרגילים יישמרו`}
            </p>
            <div className="max-h-40 overflow-y-auto rounded-md border">
              {rows.map((row, index) => (
                <div
                  key={row.key}
                  className="truncate border-b px-3 py-1.5 text-sm last:border-b-0"
                >
                  <span className="text-muted-foreground">{index + 1}. </span>
                  {row.exerciseName}
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={saving}
            >
              ביטול
            </Button>
            <Button onClick={handleSave} disabled={saving || rows.length === 0}>
              {saving && <Loader2 className="me-2 h-4 w-4 animate-spin" />}
              שמירה
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
