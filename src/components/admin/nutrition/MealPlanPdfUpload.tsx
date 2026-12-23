"use client";

import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FileText, Loader2, Upload } from "lucide-react";
import {
  MEAL_PLAN_TYPE_LABELS_HE,
  type MealPlanType,
  type TraineeMealPlanRow,
} from "@/features/nutrition/types";
import { deleteMealPlanPdf, upsertMealPlanPdf } from "@/features/nutrition";
import {
  MEAL_PLAN_TYPES,
  pdfUrlFor,
} from "@/features/nutrition/lib/meal-plan-slots";
import { EntryMenu } from "@/features/player-page/components/EntryMenu";
import { PlayerCard } from "@/features/player-page/components/PlayerCard";
import { cn } from "@/lib/utils";
import { shortDateYear } from "@/lib/utils/iso-date";
import { israelDateStr } from "@/lib/utils/israel-time";
import { DeleteConfirmDialog } from "@/components/admin/DeleteConfirmDialog";

interface MealPlanPdfUploadProps {
  userId: string;
  existingPlan: TraineeMealPlanRow | null;
}

export function MealPlanPdfUpload({
  userId,
  existingPlan,
}: MealPlanPdfUploadProps) {
  return (
    <PlayerCard title="תפריטים">
      <div className="grid gap-3 lg:grid-cols-2">
        {MEAL_PLAN_TYPES.map((planType) => (
          <MealPlanPdfSlot
            key={planType}
            userId={userId}
            planType={planType}
            existingUrl={pdfUrlFor(existingPlan, planType)}
            updatedAt={existingPlan?.updated_at ?? null}
          />
        ))}
      </div>
    </PlayerCard>
  );
}

const SLOT_NAMES: Record<MealPlanType, string> = {
  workout_day: "יום אימון",
  rest_day: "יום מנוחה",
};

interface MealPlanPdfSlotProps {
  userId: string;
  planType: MealPlanType;
  existingUrl: string | null;
  updatedAt: string | null;
}

function MealPlanPdfSlot({
  userId,
  planType,
  existingUrl,
  updatedAt,
}: MealPlanPdfSlotProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [deleting, setDeleting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const label = MEAL_PLAN_TYPE_LABELS_HE[planType];
  const hasPdf = existingUrl !== null && existingUrl !== "";
  const isLoading = isUploading || isPending;

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== "application/pdf") {
      toast.error("יש לבחור קובץ PDF בלבד");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error("הקובץ גדול מדי. מקסימום 10MB");
      return;
    }

    setIsUploading(true);

    try {
      const formData = new FormData();
      formData.append("pdf", file);
      formData.append("traineeUserId", userId);
      formData.append("planType", planType);

      const response = await fetch("/api/nutrition/upload-pdf", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "שגיאה בהעלאת הקובץ");
      }

      const { pdfUrl, pdfPath } = await response.json();

      startTransition(async () => {
        const result = await upsertMealPlanPdf(
          userId,
          planType,
          pdfUrl,
          pdfPath
        );
        if (result.success) {
          toast.success(`${label} הועלה בהצלחה`);
        } else {
          toast.error(result.error || "שגיאה בשמירת התפריט");
        }
      });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "שגיאה בהעלאת הקובץ"
      );
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const pickFile = () => fileInputRef.current?.click();

  return (
    <div className="flex items-center gap-2 rounded-2xl border border-forest/10 px-3.5 py-3">
      <FileText className={cn("size-5 shrink-0", hasPdf ? "text-done-ink" : "text-muted-foreground")} aria-hidden="true" />
      <div className="min-w-0 flex-1 ps-1">
        <h3 className="text-[15px] font-bold">{SLOT_NAMES[planType]}</h3>
        <p className="text-[13.5px] text-muted-foreground">
          {!hasPdf
            ? "PDF עד 10MB"
            : updatedAt
              ? `עודכן ${shortDateYear(israelDateStr(updatedAt))}`
              : "תפריט קיים"}
        </p>
      </div>
      {isLoading ? (
        <p role="status" className="flex h-11 items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          מעלה...
        </p>
      ) : hasPdf ? (
        <>
          <Button asChild variant="outline" size="tap" className="lg:h-10">
            <a href={existingUrl} target="_blank" rel="noopener noreferrer" aria-label={`צפייה, ${label}`}>
              צפייה
            </a>
          </Button>
          <EntryMenu name={label} onEdit={pickFile} editLabel="החלפת הקובץ" onDelete={() => setDeleting(true)} />
        </>
      ) : (
        <Button
          type="button"
          variant="secondary"
          size="tap"
          className="font-bold lg:h-10"
          onClick={pickFile}
          aria-label={`העלאה, ${label}`}
        >
          <Upload aria-hidden="true" />
          העלאה
        </Button>
      )}
      {deleting && (
        <DeleteConfirmDialog
          title={`מחיקת ${label}`}
          description="הקובץ יימחק והשחקן לא יראה אותו יותר. אי אפשר לשחזר."
          confirmLabel="מחיקה"
          successMessage="התפריט נמחק"
          errorMessage="שגיאה במחיקת התפריט"
          onDelete={async () => {
            const result = await deleteMealPlanPdf(userId, planType);
            if (result.success) return { success: true as const };
            return { error: result.error || "שגיאה במחיקה" };
          }}
          onClose={() => setDeleting(false)}
        />
      )}
      <input ref={fileInputRef} type="file" accept="application/pdf" onChange={handleFileSelect} className="hidden" />
    </div>
  );
}
