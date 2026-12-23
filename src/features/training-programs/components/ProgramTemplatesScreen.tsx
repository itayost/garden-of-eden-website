"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Copy, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { DeleteConfirmDialog } from "@/components/admin/DeleteConfirmDialog";
import { LIST_CARD_CLASS, LIST_EMPTY_CLASS, LIST_TABLE_CLASS } from "@/components/admin/lists/list-styles";
import { TopBarActions, TOP_BAR_BUTTON_CLASS } from "@/components/layout/TopBarActions";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { deleteProgramTemplateAction, duplicateProgramTemplateAction } from "@/features/training-programs/lib/actions/program-templates";
import type { OnlineTrainee, ProgramTemplateSummary } from "@/features/training-programs/lib/types";
import { usePhonePanel } from "@/hooks/usePhonePanel";
import { cn } from "@/lib/utils";
import { lengthText } from "@/lib/workouts/program-draft";
import { AssignTemplate } from "./AssignTemplate";

const NEW_HREF = "/admin/workouts/templates/program/new";
const rowId = (id: string) => `program-template-${id}`;
const lengthOf = (template: ProgramTemplateSummary) => lengthText(template.weeks, template.daysPerWeek);

interface ProgramTemplatesScreenProps {
  templates: readonly ProgramTemplateSummary[];
  trainees: readonly OnlineTrainee[];
  /** The day offered to start on: the next Sunday. */
  startsOn: string;
  /** The filter pills above the list. */
  nav: React.ReactNode;
}

/** The templates of whole programs, and the picked one beside them (instead of them on a phone). */
export function ProgramTemplatesScreen({ templates, trainees, startsOn, nav }: ProgramTemplatesScreenProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const open = templates.find((template) => template.id === openId) ?? null;
  const panel = usePhonePanel(open?.id ?? null, rowId);

  return (
    <div className="space-y-3 lg:space-y-4">
      <TopBarActions>
        <Button variant="brand" className={TOP_BAR_BUTTON_CLASS} asChild>
          <Link href={NEW_HREF}>
            <Plus aria-hidden="true" />
            תבנית חדשה
          </Link>
        </Button>
      </TopBarActions>
      <div className={cn(open && "max-lg:hidden")}>{nav}</div>

      <div className={cn("items-start gap-5", open && "lg:grid lg:grid-cols-[minmax(0,1fr)_330px] xl:grid-cols-[minmax(0,1fr)_380px]")}>
        <div className={cn(LIST_CARD_CLASS, "min-w-0", open && "max-lg:hidden")}>
          {templates.length === 0 ? (
            <p className={LIST_EMPTY_CLASS}>
              אין עדיין תבניות של תוכנית. אפשר לבנות אחת כאן, או לשמור תוכנית של שחקן כתבנית.
            </p>
          ) : (
            <>
              <Table className={cn("hidden lg:table", LIST_TABLE_CLASS)}>
                <TableHeader>
                  <TableRow>
                    <TableHead>תבנית</TableHead>
                    <TableHead>מטרה</TableHead>
                    <TableHead>נבנתה על ידי</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {templates.map((template) => (
                    <TableRow
                      key={template.id}
                      data-state={template.id === openId ? "selected" : undefined}
                      className="cursor-pointer data-[state=selected]:bg-chip"
                      onClick={() => setOpenId(template.id)}
                    >
                      <TableCell className="whitespace-normal py-2">
                        <button type="button" className="block text-start font-bold outline-none focus-visible:underline">
                          {template.name}
                        </button>
                        <span className="block text-[13px] text-muted-foreground">{lengthOf(template)}</span>
                      </TableCell>
                      <TableCell className="whitespace-normal">{template.goal || "-"}</TableCell>
                      <TableCell>{template.createdByName}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <ul className="divide-y divide-forest/10 lg:hidden">
                {templates.map((template) => (
                  <li key={template.id} id={rowId(template.id)}>
                    <button
                      type="button"
                      onClick={() => setOpenId(template.id)}
                      className="block w-full space-y-0.5 px-4 py-3 text-start outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                    >
                      <span className="block font-bold">{template.name}</span>
                      <span className="block text-[13px] text-muted-foreground">
                        {[lengthOf(template), template.goal].filter(Boolean).join(" · ")}
                      </span>
                      <span className="block text-[13px] text-muted-foreground">{template.createdByName}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        {open && (
          <div ref={panel} className="min-w-0 scroll-mt-20 lg:sticky lg:top-[4.5rem] lg:max-h-[calc(100dvh-5.5rem)] lg:overflow-y-auto lg:rounded-[18px]">
            <button
              type="button"
              onClick={() => setOpenId(null)}
              className="mb-1 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-muted-foreground lg:hidden"
            >
              <ArrowRight className="size-4" aria-hidden="true" />
              חזרה לתבניות
            </button>
            <TemplateRecord key={open.id} template={open} trainees={trainees} startsOn={startsOn} onClose={() => setOpenId(null)} />
          </div>
        )}
      </div>
    </div>
  );
}

function TemplateRecord({
  template,
  trainees,
  startsOn,
  onClose,
}: {
  template: ProgramTemplateSummary;
  trainees: readonly OnlineTrainee[];
  startsOn: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const [duplicating, startDuplicate] = useTransition();
  const duplicate = () =>
    startDuplicate(async () => {
      const result = await duplicateProgramTemplateAction(template.id);
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success("התבנית שוכפלה");
      router.refresh();
    });

  return (
    <section aria-label={template.name} className="space-y-3.5 rounded-[18px] border border-forest/10 bg-card p-4 lg:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-bold leading-snug">{template.name}</h2>
          <p className="text-sm text-muted-foreground">
            {lengthOf(template)}
            {template.goal && `. מטרה: ${template.goal}`}
          </p>
        </div>
        <Button variant="ghost" size="icon" className="-mt-1 max-lg:hidden" aria-label="סגירה" onClick={onClose}>
          <X aria-hidden="true" />
        </Button>
      </div>

      <div>
        <h3 className="text-sm font-bold">שבוע 1</h3>
        {template.firstWeek.length === 0 ? (
          <p className="py-2 text-sm text-muted-foreground">אין אימונים בשבוע הראשון.</p>
        ) : (
          <ul className="divide-y divide-forest/10">
            {template.firstWeek.map((day) => (
              <li key={day.index} className="py-2.5">
                <span className="block text-sm font-bold">אימון {day.index + 1}</span>
                <span className="block text-[13px] text-muted-foreground">
                  {[...day.blockNames, day.exerciseCount === 1 ? "תרגיל אחד" : `${day.exerciseCount} תרגילים`].join(" · ")}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <AssignTemplate template={template} trainees={trainees} startsOn={startsOn} />

      <div className="flex items-center justify-between gap-1">
        <Button variant="ghost" size="tap" asChild>
          <Link href={`/admin/workouts/templates/program/${template.id}`}>
            <Pencil aria-hidden="true" />
            עריכה
          </Link>
        </Button>
        <Button variant="ghost" size="tap" onClick={duplicate} disabled={duplicating}>
          {duplicating ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Copy aria-hidden="true" />}
          שכפול
        </Button>
        <DeleteConfirmDialog
          title={`מחיקת התבנית: ${template.name}`}
          description="התבנית תימחק לצמיתות. תוכניות שכבר נפתחו ממנה אצל שחקנים לא ישתנו."
          successMessage="התבנית נמחקה"
          errorMessage="שגיאה במחיקת התבנית"
          onDelete={() => deleteProgramTemplateAction(template.id)}
          onSuccess={() => {
            onClose();
            router.refresh();
          }}
          trigger={
            <Button variant="ghost" size="tap" className="text-destructive hover:text-destructive">
              <Trash2 aria-hidden="true" />
              מחיקה
            </Button>
          }
        />
      </div>
    </section>
  );
}
