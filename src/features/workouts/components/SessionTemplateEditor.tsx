"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BlocksEditor } from "@/features/workouts/components/blocks/BlocksEditor";
import { updateTemplateAction } from "@/lib/actions/session-templates";
import { templateToBuilderRows } from "@/lib/utils/session-import";
import { MAX_BLOCK_NAME } from "@/lib/workouts/blocks";
import { allRows, blocksToInput, toBuilderBlocks, type BuilderBlock } from "@/lib/workouts/builder-blocks";
import type { SessionTemplate, SessionTemplateSummary } from "@/types/session-template";

interface SessionTemplateEditorProps {
  template: SessionTemplate;
  /** The blocks kept for reuse, to add to a whole template. */
  savedBlocks: SessionTemplateSummary[];
}

/**
 * Edits a saved template, or a saved block, in place.
 *
 * The same blocks editor as a trainee's session: what you save is what you
 * get back.
 */
export function SessionTemplateEditor({ template, savedBlocks }: SessionTemplateEditorProps) {
  const router = useRouter();
  const [name, setName] = useState(template.name);
  const [description, setDescription] = useState(template.description ?? "");
  const [blocks, setBlocks] = useState<BuilderBlock[]>(() =>
    toBuilderBlocks(template.blocks, templateToBuilderRows(template)),
  );
  const [saving, setSaving] = useState(false);

  const isBlock = template.kind === "block";
  const rows = allRows(blocks);
  const backHref = `/admin/workouts/templates${isBlock ? "?kind=block" : ""}`;

  const handleSave = async () => {
    if (rows.length === 0) {
      toast.error("יש להוסיף לפחות תרגיל אחד");
      return;
    }
    setSaving(true);
    try {
      const result = await updateTemplateAction({
        id: template.id,
        name,
        description,
        // A kept block goes by one name, on the list and inside a session.
        ...blocksToInput(isBlock ? blocks.map((block) => ({ ...block, name })) : blocks),
      });
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success(isBlock ? "הבלוק נשמר" : "התבנית נשמרה");
      router.push(backHref);
      router.refresh();
    } catch {
      toast.error(isBlock ? "שגיאה בשמירת הבלוק" : "שגיאה בשמירת התבנית");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl text-forest">{isBlock ? "עריכת בלוק שמור" : "עריכת תבנית"}</h1>
          <p className="text-sm text-muted-foreground">
            {isBlock ? "נוצר" : "נוצרה"} על ידי {template.created_by_name}
          </p>
        </div>
        <Button variant="ghost" asChild>
          <Link href={backHref}>
            <ArrowRight className="me-2 h-4 w-4" />
            חזרה לתבניות
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="template-name">{isBlock ? "שם הבלוק" : "שם התבנית"}</Label>
          <Input
            id="template-name"
            value={name}
            maxLength={isBlock ? MAX_BLOCK_NAME : 100}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="template-description">תיאור (לא חובה)</Label>
          <Input
            id="template-description"
            value={description}
            maxLength={300}
            onChange={(event) => setDescription(event.target.value)}
          />
        </div>
      </div>

      <BlocksEditor blocks={blocks} onChange={setBlocks} savedBlocks={savedBlocks} alone={isBlock} />

      <div className="flex justify-end">
        <Button
          variant="brand"
          size="tap"
          className="max-md:flex-1 md:px-8"
          onClick={handleSave}
          disabled={saving || rows.length === 0 || !name.trim()}
        >
          {saving && <Loader2 className="animate-spin" />}
          שמירה
        </Button>
      </div>
    </div>
  );
}
