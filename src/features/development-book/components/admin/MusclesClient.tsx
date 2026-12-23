"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { DeleteConfirmDialog } from "@/components/admin/DeleteConfirmDialog";
import { FilterBar } from "@/components/admin/lists/FilterBar";
import { LIST_CARD_CLASS, LIST_EMPTY_CLASS } from "@/components/admin/lists/list-styles";
import { ListWithPanel } from "@/components/admin/lists/ListWithPanel";
import { PanelHead } from "@/components/admin/lists/PanelHead";
import { TextField } from "@/components/admin/lists/TextFields";
import { TOP_BAR_BUTTON_CLASS, TopBarActions } from "@/components/layout/TopBarActions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  createMuscle,
  deleteMuscle,
  updateMuscle,
  type BookMuscle,
} from "@/features/development-book/lib/actions/admin-book-muscles";
import { NEW_ENTRY, useEditPanel } from "@/hooks/useEditPanel";
import { cn } from "@/lib/utils";
import { BookTabs } from "./BookTabs";

const rowId = (id: string) => `muscle-${id}`;

interface MusclesClientProps {
  initialMuscles: BookMuscle[];
  isAdmin: boolean;
}

/** The muscles a drill can name, with the picked one's form beside the list. */
export function MusclesClient({ initialMuscles, isAdmin }: MusclesClientProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const { openId, open, close, onDirty, panel } = useEditPanel(rowId);

  const term = search.trim().toLowerCase();
  const muscles = term ? initialMuscles.filter((muscle) => muscle.nameHe.toLowerCase().includes(term)) : initialMuscles;
  const editing = initialMuscles.find((muscle) => muscle.id === openId) ?? null;

  const list = (
    <div className={LIST_CARD_CLASS}>
      {muscles.length === 0 ? (
        <p className={LIST_EMPTY_CLASS}>
          {initialMuscles.length === 0 ? 'אין שרירים עדיין. מתחילים מ"שריר חדש".' : "לא נמצאו שרירים בשם הזה."}
        </p>
      ) : (
        <ul className="divide-y divide-forest/10">
          {muscles.map((muscle) => (
            <li
              key={muscle.id}
              id={rowId(muscle.id)}
              className={cn("flex items-center gap-1 pe-2", muscle.id === openId && "bg-chip")}
            >
              <button
                type="button"
                onClick={() => open(muscle.id)}
                className="flex min-h-14 min-w-0 flex-1 items-center gap-3 py-2 ps-4 text-start font-bold outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              >
                {muscle.emoji && (
                  <span className="shrink-0 text-xl" aria-hidden="true">
                    {muscle.emoji}
                  </span>
                )}
                <span className="min-w-0 break-words">{muscle.nameHe}</span>
              </button>
              <Button type="button" variant="ghost" size="icon" className="max-lg:size-11" onClick={() => open(muscle.id)} aria-label={`עריכת ${muscle.nameHe}`}>
                <Pencil aria-hidden="true" />
              </Button>
              <DeleteConfirmDialog
                title={`למחוק את השריר "${muscle.nameHe}"?`}
                description="הוא יוסר גם מכל התרגילים שמשויכים אליו. אי אפשר לשחזר."
                confirmLabel="מחיקה"
                successMessage="השריר נמחק"
                errorMessage="שגיאה במחיקת שריר"
                onDelete={() => deleteMuscle(muscle.id)}
                onSuccess={() => {
                  if (muscle.id === openId) close();
                  router.refresh();
                }}
                trigger={
                  <Button type="button" variant="ghost" size="icon" className="max-lg:size-11" aria-label={`מחיקת ${muscle.nameHe}`}>
                    <Trash2 aria-hidden="true" />
                  </Button>
                }
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      <TopBarActions>
        <Button variant="brand" className={TOP_BAR_BUTTON_CLASS} onClick={() => open(NEW_ENTRY)} aria-label="שריר חדש">
          <Plus aria-hidden="true" />
          <span>
            <span className="max-lg:hidden">שריר </span>חדש
          </span>
        </Button>
      </TopBarActions>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <BookTabs active="muscles" isAdmin={isAdmin} />
        <FilterBar search={search} onSearchChange={setSearch} searchLabel="חיפוש שריר" filters={[]} className="lg:w-80 lg:[&>div]:max-w-none" />
      </div>
      <ListWithPanel
        list={list}
        panelRef={panel}
        panel={
          (editing || openId === NEW_ENTRY) && (
            <MuscleForm key={openId} muscle={editing} onDirty={onDirty} onClose={close} />
          )
        }
      />
    </div>
  );
}

function MuscleForm({ muscle, onDirty, onClose }: { muscle: BookMuscle | null; onDirty: () => void; onClose: () => void }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [name, setName] = useState(muscle?.nameHe ?? "");
  const [icon, setIcon] = useState(muscle?.emoji ?? "");

  const save = () =>
    startTransition(async () => {
      const input = { name_he: name.trim(), emoji: icon.trim() || null };
      const result = muscle ? await updateMuscle(muscle.id, input) : await createMuscle(input);
      if ("error" in result) return void toast.error(result.error);
      toast.success(muscle ? "השריר עודכן" : "השריר נוסף");
      router.refresh();
      onClose();
    });

  return (
    <Card className="p-4 lg:p-5">
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <PanelHead title={muscle?.nameHe ?? "שריר חדש"} back="חזרה לשרירים" onClose={onClose} disabled={pending} />
        <TextField
          id="muscle-name"
          label="שם השריר"
          placeholder="למשל: ירך קדמית"
          value={name}
          onChange={(value) => {
            onDirty();
            setName(value);
          }}
          disabled={pending}
        />
        <TextField
          id="muscle-icon"
          label="סמל (לא חובה)"
          value={icon}
          onChange={(value) => {
            onDirty();
            setIcon(value);
          }}
          disabled={pending}
        />
        <div className="flex gap-2">
          <Button type="submit" variant="brand" size="tap" className="flex-1" disabled={pending || !name.trim()}>
            {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
            שמירה
          </Button>
          <Button type="button" variant="ghost" size="tap" onClick={onClose} disabled={pending}>
            ביטול
          </Button>
        </div>
      </form>
    </Card>
  );
}
